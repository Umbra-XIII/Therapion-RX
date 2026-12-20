-- ============================================================================
-- Migration 0003: drug catalog  (data/drugs.js, data/inventory.js)
-- ----------------------------------------------------------------------------
-- suppliers          <- SUPPLIERS + SUPPLIER_INFO
-- drugs              <- DRUGS  (catalog attributes + live stock quantities)
-- drug_interactions  <- DRUGS[].interactions  (severity / partner / note)
--
-- Stock quantities live on `drugs` (shelf_qty / wh_qty / quarantined_qty) the
-- same way the prototype's catalog holds opening quantities; movements that
-- change them are logged in stock_movements (migration 0006).
-- ============================================================================

create table public.suppliers (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  name        text not null,
  contact     text,
  mobile      text,
  email       text,
  created_at  timestamptz not null default now(),
  unique (pharmacy_id, name)
);
create index suppliers_pharmacy_idx on public.suppliers(pharmacy_id);

create table public.drugs (
  id              text not null,                 -- stable slug from the catalog ('ciprobay')
  pharmacy_id     uuid not null references public.pharmacies(id) on delete cascade,
  brand           text not null,
  generic         text not null,
  strength        text,
  form            text,
  klass           text,                          -- therapeutic class
  type            public.drug_type not null,     -- Rx | OTC
  preg            text,                           -- pregnancy-category label
  insured         boolean not null default false,
  -- pricing (data/drugs.js)
  price           numeric(10,2) not null default 0,
  cost            numeric(10,2) not null default 0,
  margin          int,
  -- live stock (mutated by movements; see 0006)
  shelf_qty       int not null default 0,
  wh_qty          int not null default 0,
  quarantined_qty int not null default 0,
  min_qty         int not null default 0,
  expiry          text,                           -- 'YYYY-MM' like the catalog
  batch           text,
  shelf_loc       text,
  barcode         text,
  origin          text,
  supplier_id     uuid references public.suppliers(id) on delete set null,
  -- clinical reference
  dosing          text,
  timing          text,
  slots           text[] not null default '{}',  -- dosing-schedule day-slots
  food            text,
  pregnancy       text,
  side_effects    text[] not null default '{}',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (pharmacy_id, id)
);
create index drugs_supplier_idx on public.drugs(supplier_id);
create index drugs_generic_idx  on public.drugs(generic);
create trigger drugs_touch before update on public.drugs
  for each row execute function public.set_updated_at();

-- One row per known interaction of a drug (the DDI engine reads these).
create table public.drug_interactions (
  id             uuid primary key default gen_random_uuid(),
  pharmacy_id    uuid not null,
  drug_id        text not null,
  severity       public.interaction_severity not null,
  partner_generic text not null,                 -- the other drug, by generic name
  note           text,
  foreign key (pharmacy_id, drug_id)
    references public.drugs(pharmacy_id, id) on delete cascade
);
create index drug_interactions_drug_idx on public.drug_interactions(pharmacy_id, drug_id);

-- ============================================================================
-- RLS — the catalog is non-PII clinical reference data.
--   read:  any RX staff (POS, Drug Intelligence, Patients, Inventory all need it)
--   write: owner, or the Drug Intelligence ('drugs') or Inventory ('inventory')
--          module holders (price edits vs stock edits)
-- ============================================================================
alter table public.suppliers         enable row level security;
alter table public.drugs             enable row level security;
alter table public.drug_interactions enable row level security;

-- suppliers
create policy suppliers_select on public.suppliers for select
  using (pharmacy_id = public.auth_pharmacy());
create policy suppliers_write on public.suppliers for all
  using (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('inventory')))
  with check (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('inventory')));

-- drugs
create policy drugs_select on public.drugs for select
  using (pharmacy_id = public.auth_pharmacy());
create policy drugs_write on public.drugs for all
  using (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('drugs') or public.has_module('inventory')))
  with check (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('drugs') or public.has_module('inventory')));

-- drug_interactions
create policy drug_interactions_select on public.drug_interactions for select
  using (pharmacy_id = public.auth_pharmacy());
create policy drug_interactions_write on public.drug_interactions for all
  using (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('drugs')))
  with check (pharmacy_id = public.auth_pharmacy()
         and (public.is_owner() or public.has_module('drugs')));
