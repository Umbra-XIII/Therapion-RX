-- ============================================================================
-- Migration 0020: penicillins and cephalosporins warn for each other
-- ----------------------------------------------------------------------------
-- WHY it works this way, what was rejected and when to change it:
-- DECISIONS.md, entry 4. Read it before changing this file's rules.
-- FLAGGED FOR REVIEW: no Jordanian guideline was found, so this rule may change.
--
--   1. allergy_crosses() is true for a penicillin allergy and a cephalosporin, or
--      the other way round. The same rule is in app/src/lib/allergies.js: change
--      both together.
--   2. How bad the reaction was is kept with the name of the allergy, for example
--      "Penicillins (mild reaction)" or "Penicillins (serious reaction)".
--   3. sale_red_warnings() warns for the other group, except after a mild reaction.
--      A medicine of the same group keeps its red warning in every case.
--
-- Needs 0019. Idempotent: safe to run more than once.
-- ============================================================================

create or replace function public.allergy_crosses(p_allergy text, p_generic text, p_klass text)
returns boolean
language sql immutable
set search_path = public
as $$
  select ('Penicillins' = any(public.allergy_groups(p_allergy)) and 'Cephalosporins' = any(public.allergy_groups(concat_ws(' ', p_generic, p_klass))))
      or ('Cephalosporins' = any(public.allergy_groups(p_allergy)) and 'Penicillins' = any(public.allergy_groups(concat_ws(' ', p_generic, p_klass))))
$$;
revoke all on function public.allergy_crosses(text, text, text) from public, anon, authenticated;

-- The red warnings (0019). Only the allergy rule changes.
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
    select 2, 'allergy', 'Allergy (' || string_agg(distinct a.base, ', ' order by a.base) || '): ' || b.brand,
           case when bool_or(a.same) then 'Allergic reaction. ' || b.brand || ' is in the class ' || b.klass || '.'
                else 'Penicillins and cephalosporins can cause the same allergic reaction. '
                     || case when bool_or(a.name ~ ' \(serious reaction\)$') then 'This person had signs of a serious reaction before.'
                             else 'It is not known how serious the last reaction was.' end
           end, array[b.id]
    from basket b
    cross join lateral (
      select n.name, regexp_replace(n.name, ' \((mild|serious) reaction\)$', '') collate "C" as base,
             public.allergy_hits(n.name, b.generic, b.klass) as same
      from (select unnest(allergies) as name from pt union select unnest(p_allergies)) n
    ) a
    where a.same or (public.allergy_crosses(a.name, b.generic, b.klass) and a.name !~ ' \(mild reaction\)$')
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
