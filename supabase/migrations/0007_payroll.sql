-- ============================================================================
-- Migration 0007: payroll history  (data/payroll.js + the "Run payroll" action)
-- ----------------------------------------------------------------------------
-- The current register lives on `staff` (base/allowance/deductions/status).
-- These two tables capture each historical payroll RUN so paid runs are durable.
--   payroll_runs   <- one "Run payroll" event
--   payroll_lines  <- the per-staff amounts in that run
-- ============================================================================

create table public.payroll_runs (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies(id) on delete cascade,
  period      text not null,                     -- 'Jun 2026'
  run_at      timestamptz not null default now(),
  run_by      uuid references public.staff(id) on delete set null,
  total_net   numeric(12,2) not null default 0,
  staff_count int not null default 0
);
create index payroll_runs_pharmacy_idx on public.payroll_runs(pharmacy_id, run_at desc);

create table public.payroll_lines (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null,
  run_id      uuid not null references public.payroll_runs(id) on delete cascade,
  staff_id    uuid references public.staff(id) on delete set null,
  staff_name  text not null,                     -- snapshot (survives staff edits)
  base        numeric(10,2) not null default 0,
  allowance   numeric(10,2) not null default 0,
  deductions  numeric(10,2) not null default 0,
  net         numeric(10,2) not null default 0,
  status      public.pay_status not null default 'Paid'
);
create index payroll_lines_run_idx on public.payroll_lines(run_id);

-- ============================================================================
-- RLS — payroll is its own module.
-- ============================================================================
alter table public.payroll_runs  enable row level security;
alter table public.payroll_lines enable row level security;

create policy payroll_runs_all on public.payroll_runs for all
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('payroll'))
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('payroll'));

create policy payroll_lines_all on public.payroll_lines for all
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('payroll'))
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('payroll'));
