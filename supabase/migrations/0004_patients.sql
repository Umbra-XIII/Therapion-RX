-- ============================================================================
-- Migration 0004: patients  (data/patients.js)
-- ----------------------------------------------------------------------------
-- patients      <- PATIENTS  (PII + special-category health data + loyalty)
-- patient_meds  <- PATIENTS[].meds  (home medications, generic-keyed for the DDI scan)
--
-- This is the GDPR hot-zone (Art. 9 special-category data). Notes:
--  * Access is the tightest in the schema: only the 'patients' module + same
--    pharmacy. There is no cross-pharmacy read.
--  * privacy_notice fields record the Art. 13 consent captured at intake.
--  * DELETE is a real row delete (Art. 17 erasure); patient_meds cascade, and
--    the act is expected to be written to audit_log by the app.
-- ============================================================================

create table public.patients (
  id            text not null,                   -- 'P-1042' style id from the app
  pharmacy_id   uuid not null references public.pharmacies(id) on delete cascade,
  name          text not null,
  age           int,
  sex           text,
  weight_kg     numeric(6,2),
  phone         text,
  -- loyalty / CRM (data/crm.js reads tier + points)
  tier          public.loyalty_tier,
  points        int not null default 0,
  insurance     text,
  -- clinical (special-category — Art. 9)
  pregnant      boolean not null default false,
  trimester     text,
  allergies     text[] not null default '{}',
  chronic       text[] not null default '{}',
  notes         text[] not null default '{}',
  last_visit    text,
  -- GDPR Art. 13 consent captured at intake (the "+ New patient" form)
  privacy_notice_given boolean not null default false,
  privacy_notice_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (pharmacy_id, id)
);
create index patients_pharmacy_idx on public.patients(pharmacy_id);
create trigger patients_touch before update on public.patients
  for each row execute function public.set_updated_at();

-- Home medications (so the Rx-AI safety engine can scan basket x home-meds).
create table public.patient_meds (
  id          uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null,
  patient_id  text not null,
  brand       text,
  strength    text,
  generic     text not null,                     -- keyed by generic for DDI matching
  timing      text,
  foreign key (pharmacy_id, patient_id)
    references public.patients(pharmacy_id, id) on delete cascade
);
create index patient_meds_patient_idx on public.patient_meds(pharmacy_id, patient_id);

-- ============================================================================
-- RLS — patient data is the tightest scope in the system.
--   read / create / update / ERASE:  same pharmacy AND the 'patients' module.
-- (Owner has 'patients' implicitly via has_module.)
-- ============================================================================
alter table public.patients     enable row level security;
alter table public.patient_meds enable row level security;

create policy patients_all on public.patients for all
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'))
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'));

create policy patient_meds_all on public.patient_meds for all
  using (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'))
  with check (pharmacy_id = public.auth_pharmacy() and public.has_module('patients'));
