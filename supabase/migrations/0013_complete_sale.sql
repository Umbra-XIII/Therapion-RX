-- ============================================================================
-- Migration 0013: complete_sale RPC  (atomic POS dispense)
-- ----------------------------------------------------------------------------
-- Until now a POS "Complete dispense" only inserted sales + sale_items from the
-- client: shelf stock was never decremented, overselling was possible, and a
-- failed insert could diverge from the (separately written) audit entry.
--
-- This function does the whole dispense ATOMICALLY:
--   1. validates every basket line (exists, not expired*, enough shelf stock),
--   2. inserts the sale + its lines (prices read from `drugs` server-side —
--      the client's prices are never trusted),
--   3. decrements drugs.shelf_qty and logs a 'dispense' stock movement per line,
--   4. writes the audit_log entry ('Dispense' / 'Override dispense' + reason),
--   5. returns {ok, sale_id, tx, total} — or {ok:false, msg} with NO writes.
--
--   * an override (p_override = true) may dispense past clinical alerts, but
--     never past missing stock; expired stock also needs an explicit override.
--
-- SECURITY DEFINER (like submit_exam in 0012) so a POS-only role can log the
-- stock movement (whose RLS insert policy requires the inventory module); the
-- body re-checks the caller's 'pos' module access explicitly.
--
-- Call from the app:
--   supabase.rpc('complete_sale', { p_tx: 'TX-12345', p_items: [{"drug_id":"panadol","qty":2}], ... })
-- ============================================================================

create or replace function public.complete_sale(
  p_tx            text,
  p_items         jsonb,                    -- [{ "drug_id": text, "qty": int }]
  p_patient_id    text    default null,
  p_patient_label text    default null,     -- display name for the audit line
  p_discount_pct  numeric default 0,
  p_payment       text    default null,
  p_override      boolean default false,
  p_reason        text    default null,     -- override justification
  p_alerts        text[]  default null      -- overridden alert descriptions
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ph        uuid := public.auth_pharmacy();
  me        uuid := public.auth_staff_id();
  my_name   text;
  it        record;
  d         public.drugs%rowtype;
  disc      numeric := least(greatest(coalesce(p_discount_pct, 0), 0), 100);
  subtotal  numeric := 0;
  gross     numeric := 0;
  disc_amt  numeric;
  total     numeric;
  profit    numeric;
  n_items   int := 0;
  n_units   int := 0;
  sale_id   uuid;
begin
  if not public.has_module('pos') then
    raise exception 'not authorized: the pos module is required';
  end if;
  if p_tx is null or p_tx = '' then
    return jsonb_build_object('ok', false, 'msg', 'Missing transaction number.');
  end if;

  -- Pass 1: lock + validate every line, and total up from SERVER prices.
  for it in select * from jsonb_to_recordset(p_items) as x(drug_id text, qty int)
  loop
    if it.qty is null or it.qty <= 0 then continue; end if;

    select * into d from public.drugs
     where pharmacy_id = ph and id = it.drug_id for update;
    if not found then
      return jsonb_build_object('ok', false, 'msg', 'Item not found: ' || it.drug_id);
    end if;
    if public.is_expired(d.expiry) and not p_override then
      return jsonb_build_object('ok', false, 'msg',
        'GDSP: ' || d.brand || ' batch ' || coalesce(d.batch, '?') || ' is expired — quarantine it or override explicitly.');
    end if;
    if d.shelf_qty < it.qty then
      return jsonb_build_object('ok', false, 'msg',
        'Insufficient shelf stock for ' || d.brand || ' (' || d.shelf_qty || ' on shelf, ' || it.qty || ' requested). Dispatch from the warehouse first.');
    end if;

    n_items  := n_items + 1;
    n_units  := n_units + it.qty;
    subtotal := subtotal + d.price * it.qty;
    gross    := gross + (d.price - d.cost) * it.qty;
  end loop;

  if n_items = 0 then
    return jsonb_build_object('ok', false, 'msg', 'The basket is empty.');
  end if;

  disc_amt := round(subtotal * disc / 100, 2);
  total    := subtotal - disc_amt;
  profit   := gross - disc_amt;

  -- Pass 2: apply — sale, lines, stock decrement + movement log.
  insert into public.sales (pharmacy_id, tx_no, patient_id, staff_id, status,
                            discount_pct, subtotal, total, profit, payment)
  values (ph, p_tx, p_patient_id, me, 'Completed', disc, subtotal, total, profit, p_payment)
  returning id into sale_id;

  for it in select * from jsonb_to_recordset(p_items) as x(drug_id text, qty int)
  loop
    if it.qty is null or it.qty <= 0 then continue; end if;
    select * into d from public.drugs where pharmacy_id = ph and id = it.drug_id;

    insert into public.sale_items (pharmacy_id, sale_id, drug_id, qty, unit_price, line_total)
    values (ph, sale_id, it.drug_id, it.qty, d.price, round(d.price * it.qty, 2));

    update public.drugs set shelf_qty = shelf_qty - it.qty
     where pharmacy_id = ph and id = it.drug_id;

    insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, detail)
    values (ph, it.drug_id, 'dispense', it.qty, d.batch, me,
            d.brand || ' ' || coalesce(d.strength, '') || ' - ' || it.qty || ' units dispensed from shelf - ' || p_tx);
  end loop;

  -- Audit entry (actor_name snapshotted; hash-chain trigger seals the row).
  select full_name into my_name from public.staff where id = me;
  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  values (ph, me, my_name,
          case when p_override then 'Override dispense' else 'Dispense' end,
          case when p_override then 'crit'::public.audit_risk else 'ok'::public.audit_risk end,
          p_tx
            || coalesce(' · ' || nullif(p_patient_label, ''), '')
            || ' · ' || n_items || ' item' || case when n_items = 1 then '' else 's' end
            || ' · JD ' || to_char(total, 'FM999999990.00')
            || coalesce(' · reason: ' || nullif(p_reason, ''), '')
            || coalesce(' · overrode: ' || nullif(array_to_string(p_alerts, '; '), ''), ''),
          p_tx);

  return jsonb_build_object('ok', true, 'sale_id', sale_id, 'tx', p_tx,
                            'total', total, 'items', n_items, 'units', n_units);
end;
$$;

-- Signed-in users may call it; the body re-checks the 'pos' module. Never anon.
revoke all on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[]) from anon;
grant execute on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[]) to authenticated;
