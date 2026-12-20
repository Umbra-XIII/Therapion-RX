-- ============================================================================
-- Migration 0016: pharmacy settings + guided setup
-- ----------------------------------------------------------------------------
-- Extends the existing tenant-root `pharmacies` row with the owner-managed
-- operating defaults used by the Settings screen. The table already has RLS:
-- signed-in staff may read their own pharmacy and only the owner may write it.
-- Existing authenticated grants (0011) and anon revokes (0015) remain in force.
-- ============================================================================

alter table public.pharmacies
  add column if not exists branch_name text not null default 'Main Branch',
  add column if not exists license_number text,
  add column if not exists tax_number text,
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists address text,
  add column if not exists city text not null default 'Amman',
  add column if not exists country text not null default 'Jordan',
  add column if not exists language text not null default 'en',
  add column if not exists timezone text not null default 'Asia/Amman',
  add column if not exists date_format text not null default 'DD/MM/YYYY',
  add column if not exists tax_enabled boolean not null default false,
  add column if not exists tax_rate numeric(5,2) not null default 0,
  add column if not exists payment_methods text[] not null default array['Cash','Card']::text[],
  add column if not exists cashier_shifts_enabled boolean not null default true,
  add column if not exists delivery_enabled boolean not null default false,
  add column if not exists delivery_fee numeric(10,2) not null default 0,
  add column if not exists warehouse_name text not null default 'Main Warehouse',
  add column if not exists receipt_header text,
  add column if not exists receipt_footer text not null default 'Thank you for choosing our pharmacy.',
  add column if not exists receipt_show_tax boolean not null default true,
  add column if not exists label_show_price boolean not null default true,
  add column if not exists label_show_expiry boolean not null default true,
  add column if not exists fefo_enabled boolean not null default true,
  add column if not exists expiry_warning_days integer not null default 90,
  add column if not exists expiry_critical_days integer not null default 30,
  add column if not exists low_stock_alerts boolean not null default true,
  add column if not exists setup_completed_steps text[] not null default '{}'::text[],
  add column if not exists updated_at timestamptz not null default now();

update public.pharmacies
set receipt_header = name
where receipt_header is null;

alter table public.pharmacies
  alter column receipt_header set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'pharmacies_language_check'
  ) then
    alter table public.pharmacies
      add constraint pharmacies_language_check check (language in ('en', 'ar'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'pharmacies_tax_rate_check'
  ) then
    alter table public.pharmacies
      add constraint pharmacies_tax_rate_check check (tax_rate between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'pharmacies_delivery_fee_check'
  ) then
    alter table public.pharmacies
      add constraint pharmacies_delivery_fee_check check (delivery_fee >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'pharmacies_expiry_days_check'
  ) then
    alter table public.pharmacies
      add constraint pharmacies_expiry_days_check check (
        expiry_critical_days > 0
        and expiry_warning_days >= expiry_critical_days
      );
  end if;
end
$$;

drop trigger if exists pharmacies_touch on public.pharmacies;
create trigger pharmacies_touch before update on public.pharmacies
  for each row execute function public.set_updated_at();

comment on column public.pharmacies.setup_completed_steps is
  'Settings wizard stations reviewed and saved by the pharmacy owner.';

