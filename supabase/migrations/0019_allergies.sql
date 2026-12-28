-- ============================================================================
-- Migration 0019: allergies come from a list, and every sale checks them
-- ----------------------------------------------------------------------------
-- Until now an allergy was typed freely and compared with the drug's class, so
-- "penicillens" never matched. A sale without a profile (walk-in, and every sale
-- by delivery staff) had no allergies to check at all.
--
-- WHY it works this way, what was rejected and when to change it:
-- DECISIONS.md, entry 3. Read it before changing this file's rules.
--
--   1. allergy_groups() names the drug groups in a text. An allergy matches a drug
--      with the same ingredient, or a drug of the same group. The groups are the
--      same as in app/src/lib/allergies.js: change both together.
--   2. A profile remembers that the person was asked, so "no allergies" and
--      "nobody asked" are no longer the same. set_patient_allergies() changes the
--      list and writes the change to the audit log.
--   3. complete_sale needs an answer about allergies when the profile has none:
--      none known, a list, or not asked. The sale keeps that answer.
--
-- Needs 0018. Idempotent: safe to run more than once.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Does this allergy match this drug?
-- ----------------------------------------------------------------------------
create or replace function public.allergy_groups(p_text text)
returns text[]
language sql immutable
as $$
  select coalesce(array_agg(x.name), '{}') from (values
    ('Penicillins',             'cillin'),
    ('Cephalosporins',          'cephalosporin|cef'),
    ('Macrolides',              'macrolide|thromycin'),
    ('Quinolones',              'quinolone|floxacin'),
    ('Sulfonamide antibiotics', 'sul(f|ph)onamide|sul(f|ph)a(?!t)|co-trimoxazole'),
    ('Tetracyclines',           'cycline'),
    ('NSAIDs and aspirin',      'nsaid|aspirin|acetylsalicylic|ibuprofen|diclofenac|naproxen|ketoprofen|meloxicam|celecoxib|mefenamic'),
    ('ACE inhibitors',          'ace inhibitor|[aoi]pril')
  ) as x(name, pattern)
  where p_text ~* x.pattern
$$;

create or replace function public.allergy_hits(p_allergy text, p_generic text, p_klass text)
returns boolean
language sql immutable
set search_path = public
as $$
  select coalesce(trim(p_allergy), '') <> '' and (
    regexp_split_to_array(lower(trim(p_allergy)), '\s*[/+]\s*') && regexp_split_to_array(lower(trim(p_generic)), '\s*[/+]\s*')
    or public.allergy_groups(p_allergy) && public.allergy_groups(concat_ws(' ', p_generic, p_klass))
    or position(regexp_replace(lower(trim(p_allergy)), 's$', '') in lower(p_klass)) > 0
  )
$$;
revoke all on function public.allergy_groups(text) from public, anon, authenticated;
revoke all on function public.allergy_hits(text, text, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2) What is known about a person's allergies.
-- ----------------------------------------------------------------------------
alter table public.patients   add column if not exists allergies_asked_at timestamptz;   -- null = nobody asked yet
alter table public.sales      add column if not exists allergy_status text;              -- null = sold before 0019
alter table public.sales      add column if not exists allergies text[];                 -- named at the counter, not from a profile
alter table public.held_sales add column if not exists allergy_status text;
alter table public.held_sales add column if not exists allergies text[];
alter table public.sales drop constraint if exists sales_allergy_status_check;
alter table public.sales add constraint sales_allergy_status_check
  check (allergy_status in ('profile', 'none', 'listed', 'not_asked'));

create or replace function public.set_patient_allergies(p_patient_id text, p_allergies text[])
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  ph     uuid := public.auth_pharmacy();
  old_a  text[];
  new_a  text[];
begin
  if not public.has_module('patients') then
    raise exception 'not authorized: the patients module is required';
  end if;
  select coalesce(array_agg(distinct trim(a)), '{}') into new_a from unnest(p_allergies) a where trim(a) <> '';
  select allergies into old_a from public.patients where pharmacy_id = ph and id = p_patient_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'msg', 'Patient not found.');
  end if;
  update public.patients set allergies = new_a, allergies_asked_at = now() where pharmacy_id = ph and id = p_patient_id;

  insert into public.audit_log (pharmacy_id, actor_id, actor_name, action, risk, detail, entity)
  values (ph, public.auth_staff_id(), (select full_name from public.staff where id = public.auth_staff_id()),
          'Allergies updated', case when old_a <@ new_a then 'ok' else 'warn' end::public.audit_risk,
          p_patient_id || ' · before: ' || coalesce(nullif(array_to_string(old_a, ', '), ''), 'none')
               || ' · now: ' || coalesce(nullif(array_to_string(new_a, ', '), ''), 'none known'), p_patient_id);
  return jsonb_build_object('ok', true, 'allergies', to_jsonb(new_a));
end;
$$;
revoke all on function public.set_patient_allergies(text, text[]) from public, anon;
grant execute on function public.set_patient_allergies(text, text[]) to authenticated;

-- ----------------------------------------------------------------------------
-- 3) The red warnings (0018). Only the allergy rule changes.
-- ----------------------------------------------------------------------------
drop function if exists public.sale_red_warnings(uuid, text, jsonb);
create or replace function public.sale_red_warnings(p_pharmacy uuid, p_patient_id text, p_items jsonb, p_allergies text[] default null)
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
    -- one warning per drug, however many of the person's allergies it matches
    select 2, 'allergy', 'Allergy (' || string_agg(a.name, ', ' order by a.name collate "C") || '): ' || b.brand,
           'Allergic reaction. ' || b.brand || ' is in the class ' || b.klass || '.', array[b.id]
    from (select unnest(allergies) as name from pt union select unnest(p_allergies)) a
    join basket b on public.allergy_hits(a.name, b.generic, b.klass)
    group by b.id, b.brand, b.klass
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

revoke all on function public.sale_red_warnings(uuid, text, jsonb, text[]) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4) hold_sale and record_red_removal (0017), with the allergies named at the counter.
-- ----------------------------------------------------------------------------
drop function if exists public.hold_sale(jsonb, text, text, text, numeric, int, uuid);
create or replace function public.hold_sale(
  p_items jsonb, p_patient_id text default null, p_label text default null,
  p_next_step text default null, p_discount_pct numeric default 0,
  p_seconds int default null, p_id uuid default null,
  p_allergy_status text default null, p_allergies text[] default null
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
  found_w := public.sale_red_warnings(ph, p_patient_id, p_items, p_allergies);
  select coalesce(array_agg(w->>'text'), '{}') into texts from jsonb_array_elements(found_w) w;

  update public.held_sales
     set items = p_items, patient_id = p_patient_id, label = nullif(trim(p_label), ''),
         next_step = nullif(trim(p_next_step), ''), discount_pct = coalesce(p_discount_pct, 0), warnings = texts,
         allergy_status = p_allergy_status, allergies = p_allergies
   where id = p_id and pharmacy_id = ph
  returning id into hid;
  if hid is not null then
    return jsonb_build_object('ok', true, 'id', hid);
  end if;

  insert into public.held_sales (pharmacy_id, patient_id, label, items, discount_pct, warnings, next_step, held_by, allergy_status, allergies)
  values (ph, p_patient_id, nullif(trim(p_label), ''), p_items, coalesce(p_discount_pct, 0), texts,
          nullif(trim(p_next_step), ''), my_name, p_allergy_status, p_allergies)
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

drop function if exists public.record_red_removal(jsonb, text, text, int);
create or replace function public.record_red_removal(
  p_items jsonb, p_drug_id text, p_patient_id text default null, p_seconds int default null,
  p_allergies text[] default null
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
  from jsonb_array_elements(public.sale_red_warnings(ph, p_patient_id, p_items, p_allergies)) w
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

revoke all on function public.hold_sale(jsonb, text, text, text, numeric, int, uuid, text, text[]) from public, anon;
revoke all on function public.record_red_removal(jsonb, text, text, int, text[]) from public, anon;
grant execute on function public.hold_sale(jsonb, text, text, text, numeric, int, uuid, text, text[]) to authenticated;
grant execute on function public.record_red_removal(jsonb, text, text, int, text[]) to authenticated;

-- ----------------------------------------------------------------------------
-- 5) complete_sale (0018). Changed: it needs to know about allergies, keeps the
--    answer on the sale, and checks the allergies named at the counter.
-- ----------------------------------------------------------------------------
drop function if exists public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[], jsonb);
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
  p_answers       jsonb   default null,     -- { warning text: { answer, emergency, seconds } }
  p_allergy_status text   default null,     -- 'none' | 'listed' | 'not_asked', when the profile does not say
  p_allergies     text[]  default null      -- with 'listed': the allergies the person named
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
  told      text;                            -- what the sale knows about allergies
  named     text[];                          -- the allergies named at the counter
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

  -- Every sale says what is known about allergies: from the profile, or asked at
  -- the counter (DECISIONS.md, entry 3).
  if p_allergy_status = 'listed' then
    select array_agg(distinct trim(a)) into named from unnest(p_allergies) a where trim(a) <> '';
  end if;
  if exists (select 1 from public.patients p where p.pharmacy_id = ph and p.id = p_patient_id
             and (p.allergies_asked_at is not null or cardinality(p.allergies) > 0)) then
    told := 'profile';
  elsif p_allergy_status in ('none', 'not_asked') or named is not null then
    told := p_allergy_status;
  else
    return jsonb_build_object('ok', false, 'msg', 'Ask about allergies first, then complete the sale.');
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
      warned := public.sale_red_warnings(ph, p_patient_id, p_items, named);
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
  warned := public.sale_red_warnings(ph, p_patient_id, p_items, named);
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
                            discount_pct, subtotal, total, profit, payment, allergy_status, allergies)
  values (ph, p_tx, p_patient_id, me, 'Completed', disc, subtotal, total, profit, p_payment, told, named)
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
            || case told when 'not_asked' then ' · allergies not asked' when 'none' then ' · no known allergies'
                         when 'listed' then ' · allergies: ' || array_to_string(named, ', ') else '' end
            || coalesce((select string_agg(' · ' || (w->>'text')
                                          || coalesce(' (risk: ' || (w->>'effect') || ')', '')
                                          || coalesce(' · answer: ' || (w->>'answer'), ' · emergency, answer still to be written'), '')
                         from jsonb_array_elements(warned) w), ''),
          p_tx);

  return jsonb_build_object('ok', true, 'sale_id', sale_id, 'tx', p_tx,
                            'total', total, 'items', n_items, 'units', n_units);
end;
$$;

revoke all on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[], jsonb, text, text[]) from public, anon;
grant execute on function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[], jsonb, text, text[]) to authenticated;
