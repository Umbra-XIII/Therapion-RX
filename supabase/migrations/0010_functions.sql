-- ============================================================================
-- Migration 0010: stock-movement RPCs  (the server-side port of lib/inventory.js)
-- ----------------------------------------------------------------------------
-- These do a movement ATOMICALLY: update drugs quantities + log to
-- stock_movements + write an audit_log entry, all in one transaction. They run
-- as SECURITY INVOKER, so RLS still applies (the inventory module is required);
-- an explicit guard gives a clean error instead of a raw RLS failure.
--
-- Call them from the frontend in Phase 3, e.g.
--   supabase.rpc('dispatch_stock', { p_drug_id: 'panadol', p_qty: 2, p_qa_by: 'King Kong' })
-- ============================================================================

-- helper: the caller's staff id (within their pharmacy)
create or replace function public.auth_staff_id()
returns uuid
language sql stable security definer set search_path = public
as $$ select id from public.staff where user_id = auth.uid() and active limit 1 $$;

-- helper: is a 'YYYY-MM' expiry in the past (relative to the current month)?
create or replace function public.is_expired(p_expiry text)
returns boolean
language sql immutable
as $$
  select case when p_expiry is null then false
              else to_date(p_expiry || '-01', 'YYYY-MM-DD') < date_trunc('month', current_date)
         end
$$;

-- ----------------------------------------------------------------------------
-- Dispatch warehouse -> pharmacy shelf (the prototype's reported bug, fixed).
-- ----------------------------------------------------------------------------
create or replace function public.dispatch_stock(p_drug_id text, p_qty int, p_qa_by text default null)
returns jsonb
language plpgsql
as $$
declare
  ph   uuid := public.auth_pharmacy();
  d    public.drugs%rowtype;
  moved int;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;
  if public.is_expired(d.expiry) then
    return jsonb_build_object('ok', false, 'msg', 'GDSP: expired batch is quarantined - it cannot be dispatched.');
  end if;

  moved := least(greatest(floor(p_qty)::int, 0), d.wh_qty);
  if moved <= 0 then return jsonb_build_object('ok', false, 'msg', 'No warehouse stock available to dispatch.'); end if;

  update public.drugs
     set shelf_qty = shelf_qty + moved, wh_qty = wh_qty - moved
   where pharmacy_id = ph and id = p_drug_id;

  insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, qa_by, detail)
  values (ph, p_drug_id, 'dispatch', moved, d.batch, public.auth_staff_id(), p_qa_by,
          d.brand || ' ' || coalesce(d.strength,'') || ' - ' || moved || ' units WH->shelf - batch ' || coalesce(d.batch,''));

  insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
  values (ph, public.auth_staff_id(), 'Stock dispatch (WH -> shelf)', 'ok',
          d.brand || ' ' || coalesce(d.strength,'') || ' - ' || moved || ' units' ||
          case when p_qa_by is not null then ' - QA ' || p_qa_by else '' end);

  return jsonb_build_object('ok', true, 'moved', moved);
end;
$$;

-- ----------------------------------------------------------------------------
-- Receive into warehouse after a GDSP inspection. Fail -> quarantine.
-- ----------------------------------------------------------------------------
create or replace function public.receive_stock(p_drug_id text, p_qty int, p_batch text default null, p_passed boolean default true)
returns jsonb
language plpgsql
as $$
declare
  ph uuid := public.auth_pharmacy();
  d  public.drugs%rowtype;
  n  int;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;

  n := greatest(floor(p_qty)::int, 0);
  if n <= 0 then return jsonb_build_object('ok', false, 'msg', 'Enter a quantity to receive.'); end if;

  if p_passed then
    update public.drugs set wh_qty = wh_qty + n where pharmacy_id = ph and id = p_drug_id;
    insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, passed, by_staff, detail)
    values (ph, p_drug_id, 'receive', n, coalesce(p_batch, d.batch), true, public.auth_staff_id(),
            d.brand || ' - +' || n || ' to WH - GDSP inspection PASS');
    insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
    values (ph, public.auth_staff_id(), 'Stock receive (inspected)', 'ok',
            d.brand || ' - +' || n || ' to WH - batch ' || coalesce(p_batch, d.batch, '') || ' - GDSP inspection PASS');
  else
    update public.drugs set quarantined_qty = quarantined_qty + n where pharmacy_id = ph and id = p_drug_id;
    insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, passed, by_staff, detail)
    values (ph, p_drug_id, 'quarantine', n, coalesce(p_batch, d.batch), false, public.auth_staff_id(),
            d.brand || ' - ' || n || ' units QUARANTINED - GDSP inspection FAIL');
    insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
    values (ph, public.auth_staff_id(), 'Stock quarantined', 'crit',
            d.brand || ' - ' || n || ' units QUARANTINED - batch ' || coalesce(p_batch, d.batch, '') || ' - GDSP inspection FAIL');
  end if;

  return jsonb_build_object('ok', true, 'quarantined', not p_passed);
end;
$$;

-- ----------------------------------------------------------------------------
-- Documented write-off of expired / quarantined stock (GDSP disposal).
-- ----------------------------------------------------------------------------
create or replace function public.dispose_stock(p_drug_id text)
returns jsonb
language plpgsql
as $$
declare
  ph uuid := public.auth_pharmacy();
  d  public.drugs%rowtype;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;

  update public.drugs set quarantined_qty = 0 where pharmacy_id = ph and id = p_drug_id;

  insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, detail)
  values (ph, p_drug_id, 'writeoff', d.quarantined_qty, d.batch, public.auth_staff_id(),
          d.brand || ' ' || coalesce(d.strength,'') || ' - batch ' || coalesce(d.batch,'') || ' (exp ' || coalesce(d.expiry,'') || ') removed from saleable stock');

  insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
  values (ph, public.auth_staff_id(), 'Stock write-off (expired)', 'crit',
          d.brand || ' ' || coalesce(d.strength,'') || ' - batch ' || coalesce(d.batch,'') || ' (exp ' || coalesce(d.expiry,'') || ') removed from saleable stock');

  return jsonb_build_object('ok', true);
end;
$$;
