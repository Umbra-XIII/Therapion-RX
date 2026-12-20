-- ============================================================================
-- Migration 0002: identity, roles, and the helper functions RLS depends on
-- ----------------------------------------------------------------------------
-- Replaces the prototype's demo passwords (1..7) with real identity:
--   auth.users (managed by Supabase Auth)  ->  profiles (1:1)
--                                           ->  staff           (RX membership)
--                                           ->  academy_members (Academy membership)
-- A person can be both RX staff and an Academy member.
--
-- role_permissions is the editable module-access matrix from data/perms.js.
-- The helper functions at the bottom (auth_role / has_module / is_owner ...) are
-- the single source of truth that every other migration's RLS policies call.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- pharmacies — the tenant root. Every business row is scoped to one pharmacy so
-- the schema is multi-tenant from day one (you only have one to start).
-- ----------------------------------------------------------------------------
create table public.pharmacies (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  region     text not null default 'eu-central-1', -- Frankfurt; see supabase/README.md
  currency   text not null default 'JOD',           -- Jordanian Dinar
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- profiles — 1:1 with auth.users. Auto-created by a trigger on signup.
-- ----------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  locale     text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- staff — Therapion RX membership + HR/payroll register (data/payroll.js).
-- user_id is nullable so an owner can create a staff record before the person
-- has signed up; it is linked (unique) once their auth account exists.
-- ----------------------------------------------------------------------------
create table public.staff (
  id              uuid primary key default gen_random_uuid(),
  pharmacy_id     uuid not null references public.pharmacies(id) on delete cascade,
  user_id         uuid unique references auth.users(id) on delete set null,
  full_name       text not null,
  role            public.rx_role not null,
  employment_role text,                 -- free-text job title (e.g. "Pharmacist-in-charge")
  -- current payroll register (data/payroll.js -> EMPLOYEES); net = base+allowance-deductions
  base_salary     numeric(10,2) not null default 0,
  allowance       numeric(10,2) not null default 0,
  deductions      numeric(10,2) not null default 0,
  attendance_pct  int           not null default 100,
  pay_status      public.pay_status not null default 'Pending',
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index staff_pharmacy_idx on public.staff(pharmacy_id);
create trigger staff_touch before update on public.staff
  for each row execute function public.set_updated_at();

-- net pay convenience (mirrors data/payroll.js -> netOf)
create or replace function public.staff_net_pay(s public.staff)
returns numeric language sql immutable as $$
  select s.base_salary + s.allowance - s.deductions
$$;

-- ----------------------------------------------------------------------------
-- academy_members — Therapion AI Academy membership.
-- ----------------------------------------------------------------------------
create table public.academy_members (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid unique references auth.users(id) on delete cascade,
  full_name  text not null,
  role       public.academy_role not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- role_permissions — the editable matrix (data/perms.js -> DEFAULT_PERMS).
-- One row per RX role; `modules` is the set of modules that role may access.
-- Owner is always all-access in code (see has_module); the 'roles' module is
-- owner-only regardless of what is stored here.
-- ----------------------------------------------------------------------------
create table public.role_permissions (
  role       public.rx_role primary key,
  modules    public.app_module[] not null default '{}',
  updated_at timestamptz not null default now()
);
create trigger role_permissions_touch before update on public.role_permissions
  for each row execute function public.set_updated_at();

-- ============================================================================
-- AUTH HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
-- These run as SECURITY DEFINER so they can read staff/role_permissions while
-- BYPASSING RLS — that is what prevents infinite recursion when a policy on the
-- staff table needs to know "is the caller an owner?". They are the only place
-- allowed to look behind the curtain; every policy is expressed in terms of them.
-- ============================================================================

-- The caller's RX role (null if the caller is not RX staff).
create or replace function public.auth_role()
returns public.rx_role
language sql stable security definer set search_path = public
as $$ select role from public.staff where user_id = auth.uid() and active limit 1 $$;

-- The caller's pharmacy (null if not RX staff).
create or replace function public.auth_pharmacy()
returns uuid
language sql stable security definer set search_path = public
as $$ select pharmacy_id from public.staff where user_id = auth.uid() and active limit 1 $$;

-- The caller's Academy role (null if not an Academy member).
create or replace function public.auth_academy_role()
returns public.academy_role
language sql stable security definer set search_path = public
as $$ select role from public.academy_members where user_id = auth.uid() limit 1 $$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.auth_role() = 'owner', false) $$;

-- The core authorization check: may the caller use module m?
-- owner -> everything; 'roles' -> owner only; otherwise look it up in the matrix.
create or replace function public.has_module(m public.app_module)
returns boolean
language sql stable security definer set search_path = public
as $$
  select case
    when public.auth_role() is null then false
    when public.auth_role() = 'owner' then true
    when m = 'roles' then false
    else exists (
      select 1 from public.role_permissions rp
      where rp.role = public.auth_role() and m = any(rp.modules)
    )
  end
$$;

-- ============================================================================
-- AUTO-PROFILE ON SIGNUP
-- A new auth.users row automatically gets a profiles row. Staff / academy
-- membership is assigned afterward by an owner (see supabase/README.md).
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW-LEVEL SECURITY for the identity tables
-- ============================================================================
alter table public.pharmacies       enable row level security;
alter table public.profiles         enable row level security;
alter table public.staff            enable row level security;
alter table public.academy_members  enable row level security;
alter table public.role_permissions enable row level security;

-- pharmacies: you see/manage your own pharmacy; owner manages it.
create policy pharmacies_select on public.pharmacies for select
  using (id = public.auth_pharmacy() or public.is_owner());
create policy pharmacies_write on public.pharmacies for all
  using (public.is_owner()) with check (public.is_owner());

-- profiles: see your own (owner sees all); edit only your own.
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_owner());
create policy profiles_update on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- staff: see your own row; owner sees all; payroll-holders see all (for the
-- register). Only the owner creates/edits/removes staff and links accounts.
create policy staff_select on public.staff for select
  using (user_id = auth.uid() or public.is_owner() or public.has_module('payroll'));
create policy staff_write on public.staff for all
  using (public.is_owner()) with check (public.is_owner());

-- academy_members: see your own; manage only if you are an academic.
create policy academy_members_select on public.academy_members for select
  using (user_id = auth.uid() or public.auth_academy_role() = 'academic');
create policy academy_members_write on public.academy_members for all
  using (public.auth_academy_role() = 'academic')
  with check (public.auth_academy_role() = 'academic');

-- role_permissions: any RX staff may read the matrix (the sidebar nav needs it);
-- only the owner may change it.
create policy role_permissions_select on public.role_permissions for select
  using (public.auth_role() is not null);
create policy role_permissions_update on public.role_permissions for update
  using (public.is_owner()) with check (public.is_owner());
