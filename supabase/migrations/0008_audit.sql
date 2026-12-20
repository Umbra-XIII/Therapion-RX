-- ============================================================================
-- Migration 0008: audit log + sign-ins  (lib/audit.js, lib/signins.js, data/audit.js)
-- ----------------------------------------------------------------------------
-- audit_log  <- the immutable, hash-chained accountability log (GDPR Art. 5(2)).
--               POS dispenses, overrides, GDPR export/erase, price edits, stock
--               movements, payroll runs, safety blocks — everything lands here.
-- sign_ins   <- the login trail (thp_signins).
--
-- "Immutable" is enforced two ways:
--   1. RLS grants INSERT + SELECT only — never UPDATE/DELETE.
--   2. A BEFORE UPDATE/DELETE trigger raises (defence in depth).
--   3. A BEFORE INSERT trigger chains each row's SHA-256 hash to the previous
--      one, so any tampering with history is detectable.
-- ============================================================================

create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  seq         bigint generated always as identity,  -- strict chain order
  pharmacy_id uuid references public.pharmacies(id) on delete set null,
  actor_id    uuid references public.staff(id) on delete set null,
  actor_name  text,                              -- snapshot of "who" (survives staff edits)
  action      text not null,                     -- e.g. 'Override dispense', 'Patient erasure (Art.17)'
  risk        public.audit_risk not null default 'ok',
  detail      text,
  entity      text,                              -- optional: table/record reference
  ip          text,
  prev_hash   text,
  row_hash    text,
  created_at  timestamptz not null default now()
);
create index audit_log_pharmacy_idx on public.audit_log(pharmacy_id, seq desc);

-- Hash-chain each new row to the previous one (tamper-evidence).
create or replace function public.audit_hash_chain()
returns trigger
language plpgsql
as $$
declare
  prev text;
begin
  select row_hash into prev from public.audit_log order by seq desc limit 1;
  new.prev_hash := prev;
  new.row_hash := encode(
    digest(
      coalesce(prev, '') || '|' ||
      coalesce(new.id::text, '') || '|' ||
      coalesce(new.actor_name, '') || '|' ||
      coalesce(new.action, '') || '|' ||
      coalesce(new.risk::text, '') || '|' ||
      coalesce(new.detail, '') || '|' ||
      coalesce(new.created_at::text, ''),
      'sha256'),
    'hex');
  return new;
end;
$$;

create trigger audit_log_chain
  before insert on public.audit_log
  for each row execute function public.audit_hash_chain();

create trigger audit_log_immutable
  before update or delete on public.audit_log
  for each row execute function public.deny_mutation();

-- Sign-in trail.
create table public.sign_ins (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete set null,
  app        text not null,                      -- 'rx' | 'academy'
  role       text,
  full_name  text,
  ip         text,
  created_at timestamptz not null default now()
);
create index sign_ins_user_idx on public.sign_ins(user_id, created_at desc);

create trigger sign_ins_immutable
  before update or delete on public.sign_ins
  for each row execute function public.deny_mutation();

-- ============================================================================
-- RLS
--   audit_log:  read = 'audit' module; insert = any RX staff (everyone writes
--               audit entries); never update/delete.
--   sign_ins:   read = your own rows, or the 'audit' module; insert = your own
--               (any authenticated user records their own login).
-- ============================================================================
alter table public.audit_log enable row level security;
alter table public.sign_ins  enable row level security;

create policy audit_log_select on public.audit_log for select
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('audit'));
create policy audit_log_insert on public.audit_log for insert
  with check (public.auth_role() is not null
              and (pharmacy_id is null or pharmacy_id = public.auth_pharmacy()));

create policy sign_ins_select on public.sign_ins for select
  using (user_id = auth.uid() or public.has_module('audit'));
create policy sign_ins_insert on public.sign_ins for insert
  with check (user_id = auth.uid());
