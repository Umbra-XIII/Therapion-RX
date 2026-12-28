-- ============================================================================
-- Migration 0018: stock is kept per batch, and expired medicine cannot be sold
-- ----------------------------------------------------------------------------
-- Until now `drugs` held one batch number and one expiry date for each drug. A
-- new delivery was added to the same number and kept the OLD expiry date, and a
-- write-off of expired stock removed nothing.
--
-- WHY it works this way, what was rejected and when to change it:
-- DECISIONS.md, entry 2. Read it before changing this file's rules.
--
--   1. drug_batches has one line per drug and batch number, with its expiry,
--      quantities (shelf, warehouse, quarantine), supplier and receiving date.
--      The stock already on `drugs` becomes each drug's first line.
--   2. The quantities, batch and expiry on `drugs` stay as a summary that a
--      trigger keeps up to date. Signed-in users can no longer write them
--      directly; stock changes only through the functions below.
--   3. receive_stock needs a batch number and an expiry date. A new number adds
--      a line; a known number adds to its line.
--   4. dispatch_stock and complete_sale take the batch that expires first and
--      never touch an expired one. The sale keeps the batch of every unit.
--   5. An expired batch is refused for every role, also in an emergency.
--   6. dispose_stock really removes the stock, for one batch or for all.
--
-- Needs 0017. Idempotent: safe to run more than once.
-- ============================================================================

-- The month ends on Jordan's clock, not the server's (UTC).
create or replace function public.is_expired(p_expiry text)
returns boolean
language sql stable
as $$
  select case when p_expiry is null then false
              else p_expiry < to_char(now() at time zone 'Asia/Amman', 'YYYY-MM')
         end
$$;

-- ----------------------------------------------------------------------------
-- 1) One line per drug and batch.
-- ----------------------------------------------------------------------------
create table if not exists public.drug_batches (
  id              uuid primary key default gen_random_uuid(),
  pharmacy_id     uuid not null,
  drug_id         text not null,
  batch           text not null check (batch = upper(trim(batch)) and batch <> ''),
  expiry          text not null check (expiry ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),   -- 'YYYY-MM', as printed on the pack
  shelf_qty       int not null default 0 check (shelf_qty >= 0),
  wh_qty          int not null default 0 check (wh_qty >= 0),
  quarantined_qty int not null default 0 check (quarantined_qty >= 0),
  supplier_id     uuid references public.suppliers(id) on delete set null,
  received_at     timestamptz default now(),     -- null for stock from before this migration
  unique (pharmacy_id, drug_id, batch),
  foreign key (pharmacy_id, drug_id)
    references public.drugs(pharmacy_id, id) on delete cascade
);

alter table public.drug_batches enable row level security;
drop policy if exists drug_batches_select on public.drug_batches;
create policy drug_batches_select on public.drug_batches for select
  using (pharmacy_id = public.auth_pharmacy());
revoke all on public.drug_batches from anon, authenticated;
grant select on public.drug_batches to authenticated;

-- which batch each sold unit came from (null for sales before this migration)
alter table public.sale_items add column if not exists batch text;
alter table public.sale_items add column if not exists expiry text;

-- ----------------------------------------------------------------------------
-- 2) The summary on `drugs`: totals, and the batch that is next to be sold.
-- ----------------------------------------------------------------------------
create or replace function public.sync_drug_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.drugs d
     set shelf_qty = t.shelf, wh_qty = t.wh, quarantined_qty = t.quarantined,
         batch = coalesce(n.batch, d.batch), expiry = coalesce(n.expiry, d.expiry)
    from (select sum(shelf_qty) as shelf, sum(wh_qty) as wh, sum(quarantined_qty) as quarantined
            from public.drug_batches where pharmacy_id = new.pharmacy_id and drug_id = new.drug_id) t
    left join (select batch, expiry from public.drug_batches
                where pharmacy_id = new.pharmacy_id and drug_id = new.drug_id and shelf_qty + wh_qty > 0
                order by public.is_expired(expiry), shelf_qty = 0, expiry, batch limit 1) n on true
   where d.pharmacy_id = new.pharmacy_id and d.id = new.drug_id;
  return null;
end;
$$;
drop trigger if exists drug_batches_sync on public.drug_batches;
create trigger drug_batches_sync after insert or update on public.drug_batches
  for each row execute function public.sync_drug_stock();

-- A drug added with opening stock (the seed file) gets its first batch line.
create or replace function public.open_drug_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.shelf_qty + new.wh_qty + new.quarantined_qty > 0 then
    insert into public.drug_batches (pharmacy_id, drug_id, batch, expiry, shelf_qty, wh_qty, quarantined_qty, supplier_id, received_at)
    values (new.pharmacy_id, new.id, upper(trim(new.batch)), new.expiry, new.shelf_qty, new.wh_qty, new.quarantined_qty, new.supplier_id, null);
  end if;
  return null;
end;
$$;
drop trigger if exists drugs_open_stock on public.drugs;
create trigger drugs_open_stock after insert on public.drugs
  for each row execute function public.open_drug_stock();
revoke all on function public.sync_drug_stock() from public, anon, authenticated;
revoke all on function public.open_drug_stock() from public, anon, authenticated;

-- The stock there is today. Stops with an error if a drug has stock but no
-- batch number or expiry date, because such stock cannot be sold safely.
insert into public.drug_batches (pharmacy_id, drug_id, batch, expiry, shelf_qty, wh_qty, quarantined_qty, supplier_id, received_at)
select d.pharmacy_id, d.id, upper(trim(d.batch)), d.expiry, d.shelf_qty, d.wh_qty, d.quarantined_qty, d.supplier_id, null
  from public.drugs d
 where d.shelf_qty + d.wh_qty + d.quarantined_qty > 0
   and not exists (select 1 from public.drug_batches b where b.pharmacy_id = d.pharmacy_id and b.drug_id = d.id);

-- Every column except the stock summary stays editable under the 0003 policy.
revoke insert, update on public.drugs from authenticated;
grant insert (id, pharmacy_id, brand, generic, strength, form, klass, type, preg, insured, price, cost, margin,
              min_qty, shelf_loc, barcode, origin, supplier_id, dosing, timing, slots, food, pregnancy, side_effects),
      update (id, pharmacy_id, brand, generic, strength, form, klass, type, preg, insured, price, cost, margin,
              min_qty, shelf_loc, barcode, origin, supplier_id, dosing, timing, slots, food, pregnancy, side_effects)
  on public.drugs to authenticated;

-- ----------------------------------------------------------------------------
-- 3) Stock movements (0010), now per batch. SECURITY DEFINER because nobody
--    writes drug_batches directly; each one checks the inventory module.
-- ----------------------------------------------------------------------------
create or replace function public.dispatch_stock(p_drug_id text, p_qty int, p_qa_by text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph       uuid := public.auth_pharmacy();
  me       uuid := public.auth_staff_id();
  d        public.drugs%rowtype;
  b        public.drug_batches%rowtype;
  left_qty int := greatest(coalesce(p_qty, 0), 0);
  take     int;
  moved    int := 0;
  used     jsonb := '[]'::jsonb;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;
  if left_qty = 0 then return jsonb_build_object('ok', false, 'msg', 'Enter a quantity to dispatch.'); end if;

  -- first expiry, first out
  for b in select * from public.drug_batches x
            where x.pharmacy_id = ph and x.drug_id = p_drug_id and x.wh_qty > 0 and not public.is_expired(x.expiry)
            order by x.expiry, x.received_at nulls first, x.batch
  loop
    take := least(left_qty, b.wh_qty);
    update public.drug_batches set shelf_qty = shelf_qty + take, wh_qty = wh_qty - take where id = b.id;

    insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, qa_by, detail)
    values (ph, p_drug_id, 'dispatch', take, b.batch, me, p_qa_by,
            concat_ws(' ', d.brand, d.strength) || ' - ' || take || ' units WH->shelf - batch ' || b.batch || ' (exp ' || b.expiry || ')');

    used := used || jsonb_build_object('batch', b.batch, 'expiry', b.expiry, 'qty', take);
    moved := moved + take;
    left_qty := left_qty - take;
    exit when left_qty = 0;
  end loop;
  if moved = 0 then return jsonb_build_object('ok', false, 'msg', 'No in-date warehouse stock to dispatch.'); end if;

  insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
  values (ph, me, 'Stock dispatch (WH -> shelf)', 'ok',
          concat_ws(' ', d.brand, d.strength) || ' - ' || moved || ' units - '
          || (select string_agg('batch ' || (u->>'batch') || ' x' || (u->>'qty'), ', ') from jsonb_array_elements(used) u)
          || coalesce(' - QA ' || p_qa_by, ''));

  return jsonb_build_object('ok', true, 'moved', moved, 'batches', used);
end;
$$;

-- p_expiry is new: the 0010 form is dropped so that two versions never exist.
drop function if exists public.receive_stock(text, int, text, boolean);
create or replace function public.receive_stock(
  p_drug_id text, p_qty int, p_batch text default null, p_passed boolean default true, p_expiry text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph     uuid := public.auth_pharmacy();
  me     uuid := public.auth_staff_id();
  d      public.drugs%rowtype;
  b      public.drug_batches%rowtype;
  lot    text := upper(trim(coalesce(p_batch, '')));
  n      int := greatest(coalesce(p_qty, 0), 0);
  -- an expired delivery never enters saleable stock
  passed boolean := coalesce(p_passed, false) and not public.is_expired(p_expiry);
  is_new boolean;
  line   text;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;
  if n = 0 then return jsonb_build_object('ok', false, 'msg', 'Enter a quantity to receive.'); end if;
  if lot = '' then return jsonb_build_object('ok', false, 'msg', 'Enter the batch number printed on the pack.'); end if;
  if coalesce(p_expiry !~ '^[0-9]{4}-(0[1-9]|1[0-2])$', true) then
    return jsonb_build_object('ok', false, 'msg', 'Enter the expiry date printed on the pack.');
  end if;

  select * into b from public.drug_batches where pharmacy_id = ph and drug_id = p_drug_id and batch = lot;
  is_new := b.id is null;
  if b.expiry <> p_expiry then
    return jsonb_build_object('ok', false, 'msg',
      'Batch ' || lot || ' is already recorded with expiry ' || b.expiry || '. Check the batch number and expiry on the pack.');
  end if;

  insert into public.drug_batches (pharmacy_id, drug_id, batch, expiry, wh_qty, quarantined_qty, supplier_id)
  values (ph, p_drug_id, lot, p_expiry, case when passed then n else 0 end, case when passed then 0 else n end, d.supplier_id)
  on conflict (pharmacy_id, drug_id, batch) do update
     set wh_qty = drug_batches.wh_qty + excluded.wh_qty,
         quarantined_qty = drug_batches.quarantined_qty + excluded.quarantined_qty;

  line := concat_ws(' ', d.brand, d.strength) || ' - '
          || case when passed then '+' || n || ' to WH' else n || ' units QUARANTINED' end
          || ' - ' || case when is_new then 'new batch ' else 'batch ' end || lot || ' (exp ' || p_expiry || ')'
          || ' - GDSP inspection ' || case when passed then 'PASS' else 'FAIL' end;
  insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, passed, by_staff, detail)
  values (ph, p_drug_id, case when passed then 'receive' else 'quarantine' end, n, lot, passed, me, line);
  insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
  values (ph, me, case when passed then 'Stock receive (inspected)' else 'Stock quarantined' end,
          case when passed then 'ok' else 'crit' end::public.audit_risk, line);

  return jsonb_build_object('ok', true, 'quarantined', not passed, 'new_batch', is_new);
end;
$$;

-- Write off one batch, or every batch of the drug when p_batch_id is null. An
-- expired batch goes completely; from an in-date batch only what is quarantined.
drop function if exists public.dispose_stock(text);
create or replace function public.dispose_stock(p_drug_id text, p_batch_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph      uuid := public.auth_pharmacy();
  me      uuid := public.auth_staff_id();
  d       public.drugs%rowtype;
  b       public.drug_batches%rowtype;
  gone    boolean;
  n       int;
  removed int := 0;
  line    text;
begin
  if not public.has_module('inventory') then
    raise exception 'not authorized: the inventory module is required';
  end if;

  select * into d from public.drugs where pharmacy_id = ph and id = p_drug_id for update;
  if not found then return jsonb_build_object('ok', false, 'msg', 'Item not found.'); end if;

  for b in select * from public.drug_batches x
            where x.pharmacy_id = ph and x.drug_id = p_drug_id and (p_batch_id is null or x.id = p_batch_id)
            order by x.expiry, x.batch
  loop
    gone := public.is_expired(b.expiry);
    n := b.quarantined_qty + case when gone then b.shelf_qty + b.wh_qty else 0 end;
    if n = 0 then continue; end if;

    update public.drug_batches
       set quarantined_qty = 0,
           shelf_qty = case when gone then 0 else shelf_qty end,
           wh_qty    = case when gone then 0 else wh_qty end
     where id = b.id;

    line := concat_ws(' ', d.brand, d.strength) || ' - ' || n || ' units written off - batch ' || b.batch || ' (exp ' || b.expiry || ')'
            || case when gone then ' - shelf ' || b.shelf_qty || ', WH ' || b.wh_qty || ', quarantine ' || b.quarantined_qty else ' - from quarantine' end;
    insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, detail)
    values (ph, p_drug_id, 'writeoff', n, b.batch, me, line);
    insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail)
    values (ph, me, case when gone then 'Stock write-off (expired)' else 'Stock write-off (quarantine)' end, 'crit', line);
    removed := removed + n;
  end loop;

  if removed = 0 then return jsonb_build_object('ok', false, 'msg', 'Nothing to write off: no expired or quarantined stock.'); end if;
  return jsonb_build_object('ok', true, 'removed', removed);
end;
$$;

revoke all on function public.dispatch_stock(text, int, text) from public, anon;
revoke all on function public.receive_stock(text, int, text, boolean, text) from public, anon;
revoke all on function public.dispose_stock(text, uuid) from public, anon;
grant execute on function public.dispatch_stock(text, int, text) to authenticated;
grant execute on function public.receive_stock(text, int, text, boolean, text) to authenticated;
grant execute on function public.dispose_stock(text, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 4) The red warnings (0017). Only the expired rule changes: the warning shows
--    when the shelf holds expired stock and nothing in date.
-- ----------------------------------------------------------------------------
create or replace function public.sale_red_warnings(p_pharmacy uuid, p_patient_id text, p_items jsonb)
returns jsonb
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
    select id, brand, generic from basket
    union all
    select null, coalesce(m.brand, m.generic), m.generic
    from public.patient_meds m
    where m.pharmacy_id = p_pharmacy and m.patient_id = p_patient_id
  ),
  found as (
    select 1 as ord, 'pregnancy' as kind, 'Pregnancy: ' || b.brand || ' (' || b.preg || ')' as txt,
           b.pregnancy as effect, array[b.id] as ids
    from basket b join pt on pt.pregnant
    where b.preg ~* 'avoid|contraindicated'
    union all
    select 2, 'allergy', 'Allergy (' || a.name || '): ' || b.brand,
           'Allergic reaction. ' || b.brand || ' is in the class ' || b.klass || '.', array[b.id]
    from pt
    cross join lateral unnest(pt.allergies) as a(name)
    join basket b on position(regexp_replace(lower(trim(a.name)), 's$', '') in lower(b.klass)) > 0
    where trim(a.name) <> ''
    union all
    select 3, 'expired', 'Expired stock: ' || b.brand || ' (exp ' || s.expired || ')',
           'All the stock on the shelf is past its expiry date.', array[b.id]
    from basket b
    cross join lateral (
      select min(x.expiry) filter (where public.is_expired(x.expiry)) as expired,
             bool_or(not public.is_expired(x.expiry)) as has_good
      from public.drug_batches x
      where x.pharmacy_id = p_pharmacy and x.drug_id = b.id and x.shelf_qty > 0
    ) s
    where s.expired is not null and not s.has_good
    union all
    select 4, 'interaction',
           'Major interaction: ' || least(b.brand collate "C", u.brand collate "C")
             || ' ↔ ' || greatest(b.brand collate "C", u.brand collate "C"),
           i.note, array_remove(array[b.id, u.id], null)
    from basket b
    join public.drug_interactions i
      on i.pharmacy_id = p_pharmacy and i.drug_id = b.id and i.severity = 'Major'
    join universe u
      on lower(trim(u.generic)) = lower(trim(i.partner_generic)) and u.brand <> b.brand
  ),
  one_each as (
    select distinct on (ord, txt) * from found order by ord, txt, cardinality(ids) desc, effect
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'text', txt, 'effect', effect, 'drug_ids', to_jsonb(ids))
                            order by ord, txt), '[]'::jsonb)
  from one_each
$$;

revoke all on function public.sale_red_warnings(uuid, text, jsonb) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5) complete_sale (0017), selling from batches. Changed: the stock check, the
--    refusal of expired stock, and the lines, movements and decrement per batch.
-- ----------------------------------------------------------------------------
create or replace function public.complete_sale(
  p_tx            text,
  p_items         jsonb,                    -- [{ "drug_id": text, "qty": int }]
  p_patient_id    text    default null,
  p_patient_label text    default null,     -- display name for the audit line
  p_discount_pct  numeric default 0,
  p_payment       text    default null,
  p_override      boolean default false,
  p_reason        text    default null,     -- one answer for every warning (0013 callers)
  p_alerts        text[]  default null,     -- warnings the screen showed
  p_answers       jsonb   default null      -- { warning text: { answer, emergency, seconds } }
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
  b         public.drug_batches%rowtype;
  sellable  int;                             -- in-date units on the shelf
  left_qty  int;
  take      int;
  disc      numeric := least(greatest(coalesce(p_discount_pct, 0), 0), 100);
  reason    text := nullif(trim(coalesce(p_reason, '')), '');
  warned    jsonb;                           -- the red warnings, each with its answer
  alerts    text;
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
  for it in select x.drug_id, sum(x.qty)::int as qty from jsonb_to_recordset(p_items) as x(drug_id text, qty int)
            where x.qty > 0 group by x.drug_id order by x.drug_id
  loop
    select * into d from public.drugs
     where pharmacy_id = ph and id = it.drug_id for update;
    if not found then
      return jsonb_build_object('ok', false, 'msg', 'Item not found: ' || it.drug_id);
    end if;
    select coalesce(sum(x.shelf_qty), 0) into sellable from public.drug_batches x
     where x.pharmacy_id = ph and x.drug_id = it.drug_id and not public.is_expired(x.expiry);
    if sellable < it.qty then
      -- Expired stock is refused for every role, whatever the answers say (DECISIONS.md, entry 2).
      warned := public.sale_red_warnings(ph, p_patient_id, p_items);
      if exists (select 1 from jsonb_array_elements(warned) w where w->>'kind' = 'expired') then
        return jsonb_build_object('ok', false, 'blocked', true, 'warnings', warned, 'msg',
          'Expired medicine cannot be sold: ' ||
          (select string_agg(w->>'text', '; ') from jsonb_array_elements(warned) w where w->>'kind' = 'expired') || '.');
      end if;
      return jsonb_build_object('ok', false, 'msg',
        'Not enough in-date stock on the shelf for ' || d.brand || ' (' || sellable || ' on the shelf, ' || it.qty || ' requested). Dispatch from the warehouse first.');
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
  warned := public.sale_red_warnings(ph, p_patient_id, p_items);
  if jsonb_array_length(warned) = 0 and p_override then
    select coalesce(jsonb_agg(jsonb_build_object('kind', 'screen', 'text', a, 'drug_ids', '[]'::jsonb)), '[]'::jsonb)
      into warned from unnest(p_alerts) a;
  end if;
  is_over := jsonb_array_length(warned) > 0;

  if is_over then
    select string_agg(w->>'text', '; ') into alerts from jsonb_array_elements(warned) w;
    if coalesce(public.auth_role() not in ('owner', 'pharmacist'), true) then
      return jsonb_build_object('ok', false, 'blocked', true, 'warnings', warned, 'msg',
        'Red safety warning: ' || alerts || '. Only the owner or a pharmacist can continue this sale.');
    end if;

    select jsonb_agg(w || jsonb_build_object(
             'answer', coalesce(nullif(trim(p_answers->(w->>'text')->>'answer'), ''), reason),
             'emergency', coalesce((p_answers->(w->>'text')->>'emergency')::boolean, false),
             'seconds', (p_answers->(w->>'text')->>'seconds')::int))
      into warned from jsonb_array_elements(warned) w;

    if not coalesce(p_override, false)
       or exists (select 1 from jsonb_array_elements(warned) w
                  where w->>'answer' is null and not (w->>'emergency')::boolean) then
      return jsonb_build_object('ok', false, 'blocked', true, 'warnings', warned, 'msg',
        'Red safety warning: ' || alerts || '. Each warning needs an answer to continue.');
    end if;
  end if;

  disc_amt := round(subtotal * disc / 100, 2);
  total    := subtotal - disc_amt;
  profit   := gross - disc_amt;

  -- Pass 2: apply — sale, lines, stock decrement + movement log.
  insert into public.sales (pharmacy_id, tx_no, patient_id, staff_id, status,
                            discount_pct, subtotal, total, profit, payment)
  values (ph, p_tx, p_patient_id, me, 'Completed', disc, subtotal, total, profit, p_payment)
  returning id into sale_id;

  for it in select x.drug_id, sum(x.qty)::int as qty from jsonb_to_recordset(p_items) as x(drug_id text, qty int)
            where x.qty > 0 group by x.drug_id order by x.drug_id
  loop
    select * into d from public.drugs where pharmacy_id = ph and id = it.drug_id;

    -- first expiry, first out; one line per batch, so every sold unit is linked to its batch
    left_qty := it.qty;
    for b in select * from public.drug_batches x
              where x.pharmacy_id = ph and x.drug_id = it.drug_id and x.shelf_qty > 0 and not public.is_expired(x.expiry)
              order by x.expiry, x.received_at nulls first, x.batch
    loop
      take := least(left_qty, b.shelf_qty);
      update public.drug_batches set shelf_qty = shelf_qty - take where id = b.id;

      insert into public.sale_items (pharmacy_id, sale_id, drug_id, qty, unit_price, line_total, batch, expiry)
      values (ph, sale_id, it.drug_id, take, d.price, round(d.price * take, 2), b.batch, b.expiry);

      insert into public.stock_movements (pharmacy_id, drug_id, kind, qty, batch, by_staff, detail)
      values (ph, it.drug_id, 'dispense', take, b.batch, me,
              concat_ws(' ', d.brand, d.strength) || ' - ' || take || ' units dispensed from shelf - batch ' || b.batch || ' (exp ' || b.expiry || ') - ' || p_tx);

      left_qty := left_qty - take;
      exit when left_qty = 0;
    end loop;
  end loop;

  -- Audit entry (actor_name snapshotted; hash-chain trigger seals the row).
  select full_name into my_name from public.staff where id = me;

  if is_over then
    insert into public.red_warnings (pharmacy_id, sale_id, tx_no, patient_id, staff_id, staff_name, kind, warning,
                                     effect, outcome, emergency, answer, answered_by, answered_at, seconds)
    select ph, sale_id, p_tx, p_patient_id, me, my_name, w->>'kind', w->>'text', w->>'effect', 'continued',
           (w->>'emergency')::boolean, w->>'answer',
           case when w->>'answer' is not null then my_name end,
           case when w->>'answer' is not null then now() end, (w->>'seconds')::int
    from jsonb_array_elements(warned) w;
  end if;

  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  values (ph, me, my_name,
          case when is_over then 'Override dispense' else 'Dispense' end,
          case when is_over then 'crit'::public.audit_risk else 'ok'::public.audit_risk end,
          p_tx
            || coalesce(' · ' || nullif(p_patient_label, ''), '')
            || ' · ' || n_items || ' item' || case when n_items = 1 then '' else 's' end
            || ' · JD ' || to_char(total, 'FM999999990.00')
            || coalesce((select string_agg(' · ' || (w->>'text')
                                          || coalesce(' (risk: ' || (w->>'effect') || ')', '')
                                          || coalesce(' · answer: ' || (w->>'answer'), ' · emergency, answer still to be written'), '')
                         from jsonb_array_elements(warned) w), ''),
          p_tx);

  return jsonb_build_object('ok', true, 'sale_id', sale_id, 'tx', p_tx,
                            'total', total, 'items', n_items, 'units', n_units);
end;
$$;

revoke all on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[], jsonb) from public, anon;
grant execute on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[], jsonb) to authenticated;
