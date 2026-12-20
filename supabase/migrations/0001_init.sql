-- ============================================================================
-- Therapion — Phase 2 backend  ·  Migration 0001: extensions, enums, helpers
-- ----------------------------------------------------------------------------
-- This is the foundation every later migration builds on. It adds the Postgres
-- extensions we need, the domain enums (so the schema documents itself), and a
-- couple of tiny trigger helpers. No tables yet.
--
-- Run order matters: 0001 -> 0002 -> ... Supabase runs them alphabetically.
-- ============================================================================

-- gen_random_uuid() for primary keys, digest() for the audit hash-chain (0008).
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Domain enums. These mirror the constants in the React app's data layer so the
-- database speaks the same language as the UI.
-- ----------------------------------------------------------------------------

-- Therapion RX staff roles (app/src/data/roles.js -> RX_ROLES).
create type public.rx_role as enum (
  'owner', 'pharmacist', 'assistant', 'accountant', 'storekeeper', 'delivery', 'auditor'
);

-- Therapion AI Academy roles (app/src/data/roles.js -> ACADEMY_ROLES).
create type public.academy_role as enum ('academic', 'student');

-- The 8 access-controlled modules (app/src/data/perms.js -> PERM_MODULES).
-- RLS policies grant access per module; 'roles' is the owner-only management one.
create type public.app_module as enum (
  'pos', 'drugs', 'patients', 'inventory', 'sales', 'payroll', 'audit', 'roles'
);

-- Catalog / clinical enums (app/src/data/drugs.js).
create type public.drug_type      as enum ('Rx', 'OTC');
create type public.interaction_severity as enum ('Major', 'Moderate', 'Minor');

-- Sales + payroll state.
create type public.sale_status as enum ('Completed', 'Voided');
create type public.pay_status  as enum ('Paid', 'Pending');

-- Audit risk level (app/src/lib/audit.js entries use risk: ok|warn|crit).
create type public.audit_risk as enum ('ok', 'warn', 'crit');

-- Loyalty tiers (app/src/data/crm.js -> TIER_COLOR).
create type public.loyalty_tier as enum ('Gold', 'Silver', 'Bronze');

-- ----------------------------------------------------------------------------
-- Generic "touch updated_at" trigger function, reused by many tables.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Generic "this table is append-only" guard, reused by the audit + movement
-- logs. Belt-and-braces on top of RLS: even a privileged path cannot edit or
-- delete a logged row.
-- ----------------------------------------------------------------------------
create or replace function public.deny_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception '% is append-only — % is not permitted', tg_table_name, tg_op;
end;
$$;
