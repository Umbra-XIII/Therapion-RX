-- ============================================================================
-- Migration 0017: red safety warnings stop the sale on the server
-- ----------------------------------------------------------------------------
-- Until now the red warnings (pregnancy, allergy, expired stock, major
-- interaction) were worked out only on the POS screen. complete_sale accepted
-- the same basket as a normal sale, and any POS role could override.
--
-- WHY it works this way, what was rejected and when to change it:
-- DECISIONS.md, entry 1. Read it before changing this file's rules.
--
--   1. sale_red_warnings() works out the red warnings from the saved patient and
--      drug data, with what each one can cause. It mirrors app/src/lib/safety.js
--      and is the single place to extend later (the medical AI can feed the
--      same lock).
--   2. red_warnings keeps one row per warning: the drugs, the effect, what was
--      done (removed / held / continued), the answer and the time it took.
--   3. complete_sale refuses a sale with red warnings unless the caller is an
--      owner or pharmacist AND each warning has an answer, or is marked as an
--      emergency. An emergency answer is added later with answer_red_warning().
--   4. held_sales keeps baskets that wait for a check. A row is deleted when the
--      sale is completed or cancelled; red_warnings and audit_log keep the record.
--   5. Direct inserts into sales / sale_items are closed, because they would go
--      around the lock. complete_sale is SECURITY DEFINER and keeps working.
--
-- complete_sale gains one optional parameter (p_answers); callers of the 0013
-- form still work. Idempotent: safe to run more than once.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) The red warnings for a basket, as a list of
--    { kind, text, effect, drug_ids }. Internal: called by the functions below.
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
    select 3, 'expired', 'Expired stock: ' || b.brand || ' (exp ' || b.expiry || ')',
           'The batch is past its expiry date.', array[b.id]
    from basket b
    where public.is_expired(b.expiry)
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
-- 2) The record of every red warning. Written only by the functions below;
--    audit_log holds a sealed copy of each step.
-- ----------------------------------------------------------------------------
create table if not exists public.red_warnings (
  id             uuid primary key default gen_random_uuid(),
  pharmacy_id    uuid not null references public.pharmacies(id) on delete cascade,
  sale_id        uuid references public.sales(id) on delete set null,
  tx_no          text,                          -- null unless the sale continued
  patient_id     text,
  staff_id       uuid references public.staff(id) on delete set null,
  staff_name     text,                          -- snapshot of who decided
  kind           text not null,                 -- pregnancy | allergy | expired | interaction | screen
  warning        text not null,
  effect         text,                          -- what it can cause
  outcome        text not null check (outcome in ('removed', 'held', 'continued')),
  emergency      boolean not null default false,
  answer         text,                          -- what was done to make it safe, in their own words
  answered_by    text,
  answered_at    timestamptz,
  seconds        int,                           -- from the warning to the decision
  created_at     timestamptz not null default now(),
  foreign key (pharmacy_id, patient_id)
    references public.patients(pharmacy_id, id) on delete set null (patient_id)
);
create index if not exists red_warnings_pharmacy_idx on public.red_warnings(pharmacy_id, created_at desc);

alter table public.red_warnings enable row level security;
drop policy if exists red_warnings_select on public.red_warnings;
create policy red_warnings_select on public.red_warnings for select
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('audit'));
revoke all on public.red_warnings from anon, authenticated;
grant select on public.red_warnings to authenticated;

-- ----------------------------------------------------------------------------
-- 3) Sales on hold. Visible to everyone who can sell.
-- ----------------------------------------------------------------------------
create table if not exists public.held_sales (
  id             uuid primary key default gen_random_uuid(),
  pharmacy_id    uuid not null references public.pharmacies(id) on delete cascade,
  patient_id     text,
  label          text,                          -- the name to call out
  items          jsonb not null,                -- [{ "drug_id": text, "qty": int }]
  discount_pct   numeric not null default 0,
  warnings       text[] not null default '{}',
  next_step      text,                          -- 'waiting for Dr. Ahmad'
  held_by        text,
  created_at     timestamptz not null default now(),
  foreign key (pharmacy_id, patient_id)
    references public.patients(pharmacy_id, id) on delete cascade
);
create index if not exists held_sales_pharmacy_idx on public.held_sales(pharmacy_id, created_at);

alter table public.held_sales enable row level security;
drop policy if exists held_sales_select on public.held_sales;
create policy held_sales_select on public.held_sales for select
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('pos'));
revoke all on public.held_sales from anon, authenticated;
grant select on public.held_sales to authenticated;

-- Hold a basket, or update one that is already on hold (p_id).
create or replace function public.hold_sale(
  p_items jsonb, p_patient_id text default null, p_label text default null,
  p_next_step text default null, p_discount_pct numeric default 0,
  p_seconds int default null, p_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph       uuid := public.auth_pharmacy();
  me       uuid := public.auth_staff_id();
  my_name  text;
  found_w  jsonb;
  texts    text[];
  hid      uuid;
begin
  if not public.has_module('pos') then
    raise exception 'not authorized: the pos module is required';
  end if;
  if not exists (select 1 from jsonb_to_recordset(p_items) as x(drug_id text, qty int) where x.qty > 0) then
    return jsonb_build_object('ok', false, 'msg', 'The basket is empty.');
  end if;

  select full_name into my_name from public.staff where id = me;
  found_w := public.sale_red_warnings(ph, p_patient_id, p_items);
  select coalesce(array_agg(w->>'text'), '{}') into texts from jsonb_array_elements(found_w) w;

  update public.held_sales
     set items = p_items, patient_id = p_patient_id, label = nullif(trim(p_label), ''),
         next_step = nullif(trim(p_next_step), ''), discount_pct = coalesce(p_discount_pct, 0), warnings = texts
   where id = p_id and pharmacy_id = ph
  returning id into hid;
  if hid is not null then
    return jsonb_build_object('ok', true, 'id', hid);
  end if;

  insert into public.held_sales (pharmacy_id, patient_id, label, items, discount_pct, warnings, next_step, held_by)
  values (ph, p_patient_id, nullif(trim(p_label), ''), p_items, coalesce(p_discount_pct, 0), texts,
          nullif(trim(p_next_step), ''), my_name)
  returning id into hid;

  insert into public.red_warnings (pharmacy_id, patient_id, staff_id, staff_name, kind, warning, effect, outcome, seconds)
  select ph, p_patient_id, me, my_name, w->>'kind', w->>'text', w->>'effect', 'held', p_seconds
  from jsonb_array_elements(found_w) w;

  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  values (ph, me, my_name, 'Sale held', 'warn',
          concat_ws(' · ', nullif(array_to_string(texts, '; '), ''), 'next step: ' || nullif(trim(p_next_step), '')),
          hid::text);
  return jsonb_build_object('ok', true, 'id', hid);
end;
$$;

-- Take a sale off hold: completed, or cancelled.
create or replace function public.close_held_sale(p_id uuid, p_cancelled boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph uuid := public.auth_pharmacy();
  h  public.held_sales%rowtype;
begin
  if not public.has_module('pos') then
    raise exception 'not authorized: the pos module is required';
  end if;
  delete from public.held_sales where id = p_id and pharmacy_id = ph returning * into h;
  if h.id is null then
    return jsonb_build_object('ok', false, 'msg', 'This sale is no longer on hold.');
  end if;
  if p_cancelled then
    insert into public.audit_log (pharmacy_id, actor_id, action, risk, detail, entity)
    values (ph, public.auth_staff_id(), 'Held sale cancelled', 'ok', array_to_string(h.warnings, '; '), h.id::text);
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Record that a drug was removed because of a red warning. p_items is the
-- basket before the drug was taken out.
create or replace function public.record_red_removal(
  p_items jsonb, p_drug_id text, p_patient_id text default null, p_seconds int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph       uuid := public.auth_pharmacy();
  me       uuid := public.auth_staff_id();
  my_name  text;
  found_w  jsonb;
begin
  if not public.has_module('pos') then
    raise exception 'not authorized: the pos module is required';
  end if;
  select coalesce(jsonb_agg(w), '[]'::jsonb) into found_w
  from jsonb_array_elements(public.sale_red_warnings(ph, p_patient_id, p_items)) w
  where w->'drug_ids' ? p_drug_id;
  if jsonb_array_length(found_w) = 0 then
    return jsonb_build_object('ok', false, 'msg', 'No red warning for this drug.');
  end if;

  select full_name into my_name from public.staff where id = me;
  insert into public.red_warnings (pharmacy_id, patient_id, staff_id, staff_name, kind, warning, effect, outcome, seconds)
  select ph, p_patient_id, me, my_name, w->>'kind', w->>'text', w->>'effect', 'removed', p_seconds
  from jsonb_array_elements(found_w) w;

  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  select ph, me, my_name, 'Drug removed after red warning', 'ok',
         (select brand from public.drugs where pharmacy_id = ph and id = p_drug_id)
           || ' · ' || (select string_agg(w->>'text', '; ') from jsonb_array_elements(found_w) w),
         p_drug_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- The emergency answers still missing: all of them for the owner, their own for
-- a pharmacist.
create or replace function public.red_answers_due()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'tx_no', r.tx_no, 'warning', r.warning, 'effect', r.effect,
           'staff_name', r.staff_name, 'created_at', r.created_at, 'patient_name', p.name)
         order by r.created_at), '[]'::jsonb)
  from public.red_warnings r
  left join public.patients p on p.pharmacy_id = r.pharmacy_id and p.id = r.patient_id
  where r.pharmacy_id = public.auth_pharmacy()
    and r.outcome = 'continued' and r.answer is null
    and (public.is_owner() or (public.auth_role() = 'pharmacist' and r.staff_id = public.auth_staff_id()))
$$;

-- Write a missing answer. It can be written once.
create or replace function public.answer_red_warning(p_id uuid, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph       uuid := public.auth_pharmacy();
  me       uuid := public.auth_staff_id();
  my_name  text;
  ans      text := nullif(trim(coalesce(p_answer, '')), '');
  r        public.red_warnings%rowtype;
begin
  if coalesce(public.auth_role() not in ('owner', 'pharmacist'), true) then
    raise exception 'not authorized: only the owner or a pharmacist can answer';
  end if;
  if ans is null then
    return jsonb_build_object('ok', false, 'msg', 'The answer is empty.');
  end if;
  select full_name into my_name from public.staff where id = me;

  update public.red_warnings
     set answer = ans, answered_by = my_name, answered_at = now()
   where id = p_id and pharmacy_id = ph and outcome = 'continued' and answer is null
     and (public.is_owner() or staff_id = me)
  returning * into r;
  if r.id is null then
    return jsonb_build_object('ok', false, 'msg', 'This warning is already answered, or belongs to another pharmacist.');
  end if;

  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  values (ph, me, my_name, 'Red warning answered', 'warn',
          r.tx_no || ' · ' || r.warning || ' · answer: ' || ans, r.tx_no);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.hold_sale(jsonb, text, text, text, numeric, int, uuid) from public, anon;
revoke all on function public.close_held_sale(uuid, boolean) from public, anon;
revoke all on function public.record_red_removal(jsonb, text, text, int) from public, anon;
revoke all on function public.red_answers_due() from public, anon;
revoke all on function public.answer_red_warning(uuid, text) from public, anon;
grant execute on function public.hold_sale(jsonb, text, text, text, numeric, int, uuid) to authenticated;
grant execute on function public.close_held_sale(uuid, boolean) to authenticated;
grant execute on function public.record_red_removal(jsonb, text, text, int) to authenticated;
grant execute on function public.red_answers_due() to authenticated;
grant execute on function public.answer_red_warning(uuid, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 4) complete_sale (0013) + the lock. search_path keeps `extensions` (0014).
--    The 0013 form is dropped so that two versions never exist side by side.
-- ----------------------------------------------------------------------------
drop function if exists public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[]);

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

-- ----------------------------------------------------------------------------
-- 5) A sale can only be created through complete_sale.
-- ----------------------------------------------------------------------------
drop policy if exists sales_insert on public.sales;
drop policy if exists sale_items_insert on public.sale_items;
revoke insert on public.sales, public.sale_items from authenticated;
