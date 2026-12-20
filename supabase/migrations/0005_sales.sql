-- ============================================================================
-- Migration 0005: sales + CRM  (data/sales.js, data/crm.js)
-- ----------------------------------------------------------------------------
-- sales       <- a POS dispense (the "Complete dispense" / override flow)
-- sale_items  <- the basket lines
-- campaigns   <- CAMPAIGNS (AI outreach cards)
--
-- The SALES_KPIS / PROCUREMENT / TOP_SELLERS figures in the prototype are
-- aggregates; in production they are computed from these rows. A couple of
-- reporting views are provided at the end as a starting point.
-- ============================================================================

create table public.sales (
  id            uuid primary key default gen_random_uuid(),
  pharmacy_id   uuid not null references public.pharmacies(id) on delete cascade,
  tx_no         text not null,                   -- 'TX-90431'
  patient_id    text,                            -- null for walk-in
  staff_id      uuid references public.staff(id) on delete set null,
  status        public.sale_status not null default 'Completed',
  discount_pct  numeric(5,2) not null default 0,
  subtotal      numeric(10,2) not null default 0,
  total         numeric(10,2) not null default 0,
  profit        numeric(10,2) not null default 0,
  payment       text,                            -- 'Insurance · Royal', 'Cash', 'Card'
  created_at    timestamptz not null default now(),
  unique (pharmacy_id, tx_no),
  -- soft FK to patients (kept loose so an Art. 17 erasure of a patient does not
  -- block on historical, lawfully-retained sales records)
  foreign key (pharmacy_id, patient_id)
    references public.patients(pharmacy_id, id) on delete set null
);
create index sales_pharmacy_idx on public.sales(pharmacy_id, created_at desc);

create table public.sale_items (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null,
  sale_id     uuid not null references public.sales(id) on delete cascade,
  drug_id     text not null,
  qty         int not null default 1,
  unit_price  numeric(10,2) not null default 0,
  line_total  numeric(10,2) not null default 0,
  foreign key (pharmacy_id, drug_id)
    references public.drugs(pharmacy_id, id) on delete restrict
);
create index sale_items_sale_idx on public.sale_items(sale_id);

create table public.campaigns (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  title       text not null,
  detail      text,
  color       text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index campaigns_pharmacy_idx on public.campaigns(pharmacy_id);

-- ============================================================================
-- RLS
--   sales / sale_items:  read = 'sales' or 'pos'; create = 'pos';
--                        void (UPDATE) = owner only; no deletes.
--   campaigns:           the CRM lives in the 'patients' module.
-- ============================================================================
alter table public.sales      enable row level security;
alter table public.sale_items enable row level security;
alter table public.campaigns  enable row level security;

create policy sales_select on public.sales for select
  using (pharmacy_id = public.auth_pharmacy()
         and (public.has_module('sales') or public.has_module('pos')));
create policy sales_insert on public.sales for insert
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('pos'));
create policy sales_void on public.sales for update
  using (pharmacy_id = public.auth_pharmacy() and public.is_owner())
  with check (pharmacy_id = public.auth_pharmacy() and public.is_owner());

create policy sale_items_select on public.sale_items for select
  using (pharmacy_id = public.auth_pharmacy()
         and (public.has_module('sales') or public.has_module('pos')));
create policy sale_items_insert on public.sale_items for insert
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('pos'));

create policy campaigns_select on public.campaigns for select
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'));
create policy campaigns_write on public.campaigns for all
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'))
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'));

-- ----------------------------------------------------------------------------
-- Reporting views (computed, not stored). These honour the underlying table RLS
-- because they run as the querying user (security_invoker).
-- ----------------------------------------------------------------------------
create view public.v_sales_daily
  with (security_invoker = true) as
  select pharmacy_id,
         date_trunc('day', created_at)::date as day,
         count(*)                            as transactions,
         sum(total)  filter (where status = 'Completed') as revenue,
         sum(profit) filter (where status = 'Completed') as profit
  from public.sales
  group by pharmacy_id, date_trunc('day', created_at)::date;

create view public.v_top_sellers
  with (security_invoker = true) as
  select si.pharmacy_id, si.drug_id, d.brand, sum(si.qty) as units
  from public.sale_items si
  join public.drugs d on d.pharmacy_id = si.pharmacy_id and d.id = si.drug_id
  join public.sales s on s.id = si.sale_id and s.status = 'Completed'
  group by si.pharmacy_id, si.drug_id, d.brand;
