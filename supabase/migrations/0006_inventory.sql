-- ============================================================================
-- Migration 0006: inventory movements  (lib/inventory.js)
-- ----------------------------------------------------------------------------
-- stock_movements  <- dispatchStock / receiveStock / disposeStock
--
-- The live quantities live on `drugs` (0003). Every change to them is recorded
-- here as an append-only movement so stock is fully traceable (GDSP). The RPC
-- functions that perform a movement atomically (update drugs + log here + write
-- audit) are added in 0010, after the audit_log table exists.
-- ============================================================================

create table public.stock_movements (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  drug_id     text not null,
  kind        text not null,                     -- 'dispatch' | 'receive' | 'quarantine' | 'writeoff'
  qty         int not null,
  batch       text,
  passed      boolean,                           -- GDSP receiving inspection result
  by_staff    uuid references public.staff(id) on delete set null,
  qa_by       text,
  detail      text,
  created_at  timestamptz not null default now(),
  foreign key (pharmacy_id, drug_id)
    references public.drugs(pharmacy_id, id) on delete cascade
);
create index stock_movements_drug_idx on public.stock_movements(pharmacy_id, drug_id, created_at desc);

-- Append-only: a logged movement is never edited or deleted.
create trigger stock_movements_immutable
  before update or delete on public.stock_movements
  for each row execute function public.deny_mutation();

-- ============================================================================
-- RLS
--   read:   'inventory' or 'audit'
--   create: 'inventory'  (dispatch/receive/dispose)
--   no update/delete (also blocked by the immutability trigger above)
-- ============================================================================
alter table public.stock_movements enable row level security;

create policy stock_movements_select on public.stock_movements for select
  using (pharmacy_id = public.auth_pharmacy()
         and (public.has_module('inventory') or public.has_module('audit')));
create policy stock_movements_insert on public.stock_movements for insert
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('inventory'));
