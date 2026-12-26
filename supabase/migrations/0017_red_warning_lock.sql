-- ============================================================================
-- Migration 0017: a red safety warning stops the sale on the server
-- ----------------------------------------------------------------------------
-- Until now the red warnings (pregnancy, allergy, expired stock, major
-- interaction) were worked out only on the POS screen. complete_sale accepted
-- the same basket as a normal sale, and any POS role could override.
--
-- Rule (project lead, 2026-12-26): only the owner or a pharmacist may continue
-- a sale after a red warning, and a typed reason is required.
--
--   1. sales gets two columns: the warnings and the reason.
--   2. sale_red_alerts() works out the red warnings from the saved patient and
--      drug data. It mirrors app/src/lib/safety.js and is the single place to
--      extend later (the medical AI can feed the same lock).
--   3. complete_sale refuses a sale with red warnings unless the caller is an
--      owner or pharmacist AND gave a reason. On success the warnings and the
--      reason are stored on the sale and in the audit log.
--   4. Direct inserts into sales / sale_items are closed, because they would go
--      around the lock. complete_sale is SECURITY DEFINER and keeps working.
--
-- Same function signature as 0013. Idempotent: safe to run more than once.
-- ============================================================================

alter table public.sales
  add column if not exists safety_alerts   text[] not null default '{}'::text[],
  add column if not exists override_reason text;

-- ----------------------------------------------------------------------------
-- The red warnings for a basket. Internal: called only by complete_sale.
-- ----------------------------------------------------------------------------
create or replace function public.sale_red_alerts(p_pharmacy uuid, p_patient_id text, p_items jsonb)
returns text[]
language sql
stable
set search_path = public
as $$
  with basket as (
    select d.*
    from public.drugs d
    where d.pharmacy_id = p_pharmacy
      and d.id in (select x.drug_id from jsonb_to_recordset(p_items) as x(drug_id text, qty int) where x.qty > 0)
  ),
  pt as (
    select * from public.patients where pharmacy_id = p_pharmacy and id = p_patient_id
  ),
  universe as (
    select brand, generic from basket
    union all
    select coalesce(m.brand, m.generic), m.generic
    from public.patient_meds m
    where m.pharmacy_id = p_pharmacy and m.patient_id = p_patient_id
  ),
  found as (
    select 1 as ord, 'Pregnancy: ' || b.brand || ' (' || b.preg || ')' as txt
    from basket b join pt on pt.pregnant
    where b.preg ~* 'avoid|contraindicated'
    union
    select 2, 'Allergy (' || a.name || '): ' || b.brand
    from pt
    cross join lateral unnest(pt.allergies) as a(name)
    join basket b on position(regexp_replace(lower(trim(a.name)), 's$', '') in lower(b.klass)) > 0
    where trim(a.name) <> ''
    union
    select 3, 'Expired stock: ' || b.brand || ' (exp ' || b.expiry || ')'
    from basket b
    where public.is_expired(b.expiry)
    union
    select 4, 'Major interaction: ' || least(b.brand, u.brand) || ' ↔ ' || greatest(b.brand, u.brand)
    from basket b
    join public.drug_interactions i
      on i.pharmacy_id = p_pharmacy and i.drug_id = b.id and i.severity = 'Major'
    join universe u
      on lower(trim(u.generic)) = lower(trim(i.partner_generic)) and u.brand <> b.brand
  )
  select coalesce(array_agg(txt order by ord, txt), '{}'::text[]) from found
$$;

revoke all on function public.sale_red_alerts(uuid, text, jsonb) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- complete_sale (0013) + the lock. search_path keeps `extensions` (0014).
-- ----------------------------------------------------------------------------
create or replace function public.complete_sale(
  p_tx            text,
  p_items         jsonb,                    -- [{ "drug_id": text, "qty": int }]
  p_patient_id    text    default null,
  p_patient_label text    default null,     -- display name for the audit line
  p_discount_pct  numeric default 0,
  p_payment       text    default null,
  p_override      boolean default false,
  p_reason        text    default null,     -- override justification
  p_alerts        text[]  default null      -- warnings the screen showed
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph        uuid := public.auth_pharmacy();
  me        uuid := public.auth_staff_id();
  my_name   text;
  it        record;
  d         public.drugs%rowtype;
  disc      numeric := least(greatest(coalesce(p_discount_pct, 0), 0), 100);
  reason    text := nullif(trim(coalesce(p_reason, '')), '');
  alerts    text[];
  is_over   boolean;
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

  -- The lock: the server's own warnings decide. If it finds none but the screen
  -- reported an override, the screen's warnings are held to the same rule.
  alerts := public.sale_red_alerts(ph, p_patient_id, p_items);
  if cardinality(alerts) = 0 and p_override then
    alerts := coalesce(p_alerts, '{}'::text[]);
  end if;
  is_over := cardinality(alerts) > 0;

  if is_over then
    if coalesce(public.auth_role() not in ('owner', 'pharmacist'), true) then
      return jsonb_build_object('ok', false, 'blocked', true, 'alerts', to_jsonb(alerts), 'msg',
        'Red safety warning: ' || array_to_string(alerts, '; ') || '. Only the owner or a pharmacist can continue this sale.');
    end if;
    if not coalesce(p_override, false) or reason is null then
      return jsonb_build_object('ok', false, 'blocked', true, 'alerts', to_jsonb(alerts), 'msg',
        'Red safety warning: ' || array_to_string(alerts, '; ') || '. A reason is required to continue.');
    end if;
  end if;

  disc_amt := round(subtotal * disc / 100, 2);
  total    := subtotal - disc_amt;
  profit   := gross - disc_amt;

  -- Pass 2: apply — sale, lines, stock decrement + movement log.
  insert into public.sales (pharmacy_id, tx_no, patient_id, staff_id, status,
                            discount_pct, subtotal, total, profit, payment,
                            safety_alerts, override_reason)
  values (ph, p_tx, p_patient_id, me, 'Completed', disc, subtotal, total, profit, p_payment,
          alerts, case when is_over then reason end)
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
          case when is_over then 'Override dispense' else 'Dispense' end,
          case when is_over then 'crit'::public.audit_risk else 'ok'::public.audit_risk end,
          p_tx
            || coalesce(' · ' || nullif(p_patient_label, ''), '')
            || ' · ' || n_items || ' item' || case when n_items = 1 then '' else 's' end
            || ' · JD ' || to_char(total, 'FM999999990.00')
            || case when is_over then ' · reason: ' || reason || ' · overrode: ' || array_to_string(alerts, '; ') else '' end,
          p_tx);

  return jsonb_build_object('ok', true, 'sale_id', sale_id, 'tx', p_tx,
                            'total', total, 'items', n_items, 'units', n_units);
end;
$$;

revoke all on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[]) from public, anon;
grant execute on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[]) to authenticated;

-- ----------------------------------------------------------------------------
-- A sale can only be created through complete_sale.
-- ----------------------------------------------------------------------------
drop policy if exists sales_insert on public.sales;
drop policy if exists sale_items_insert on public.sale_items;
revoke insert on public.sales, public.sale_items from authenticated;
