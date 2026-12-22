# Therapion — Phase 2 backend (Supabase)

> **Status (2026-12-19):** live project "Therapion RX 2" (ref `zhccqkkruseswjqsabdb`,
> Frankfurt). Migrations **0001–0015 are applied**; **0016 (Settings) is not applied yet**;
> the next new migration is 0017. Sections below that say "not yet applied" or "0001 → 0010"
> date from June 2026. Current status: `PROGRESS.md`; handover steps: the owner's private handover notes (kept outside the repo).

This folder is the **database + security layer** for Therapion. It turns the
React app's in-browser demo data into a real, durable, access-controlled
Postgres database — the "secure plumbing underneath" from the
[architecture roadmap](../Therapion-Architecture-Roadmap.md).

> **You build this against your own Supabase account.** I (Claude) can't log into
> Supabase for you, so everything here is migration files + a step-by-step guide.
> You stay in control of the credentials.

## Decisions baked in (from the Phase 2 kickoff)

| Decision | Choice | Why |
|----------|--------|-----|
| First market | **Jordan / MENA** | Matches the app's Jordanian Dinar; PDPL mirrors GDPR |
| Database region | **EU (Frankfurt) — `eu-central-1`** | Nearest Supabase region; gives EU data residency + encryption, no HIPAA overhead |
| Privacy bar | **GDPR** | Build to the highest bar = ready for any market |

If you later add **US patients**, you'll need a HIPAA-eligible host + a signed BAA
(Supabase offers this on paid plans) — revisit before that point.

## What's in here

```
supabase/
  migrations/      ← the schema, run in order 0001 → 0010
  seed.sql         ← reference data (drug catalog, suppliers, role matrix) — safe to load
  seed_demo.sql    ← DEMO ONLY fictional patients/staff — never load in production
  tools/gen-seed.mjs ← regenerates the two seed files from the app's data layer
  README.md        ← you are here
```

Each migration maps 1:1 to the app's data layer, so the database speaks the same
language as the UI:

| Migration | Builds | From |
|-----------|--------|------|
| `0001_init` | extensions, enums, trigger helpers | — |
| `0002_identity_and_roles` | `pharmacies`, `profiles`, `staff`, `academy_members`, `role_permissions` + the auth helper functions | `data/roles.js`, `data/perms.js`, `data/payroll.js` |
| `0003_catalog` | `suppliers`, `drugs`, `drug_interactions` | `data/drugs.js`, `data/inventory.js` |
| `0004_patients` | `patients`, `patient_meds` | `data/patients.js` |
| `0005_sales` | `sales`, `sale_items`, `campaigns` + reporting views | `data/sales.js`, `data/crm.js` |
| `0006_inventory` | `stock_movements` | `lib/inventory.js` |
| `0007_payroll` | `payroll_runs`, `payroll_lines` | `data/payroll.js` |
| `0008_audit` | `audit_log` (append-only, hash-chained), `sign_ins` | `lib/audit.js`, `lib/signins.js` |
| `0009_academy` | `teaching_cases`, `exam_papers`, `exam_questions`, `exam_attempts` | `data/academy.js`, `lib/cases.js` |
| `0010_functions` | `dispatch_stock` / `receive_stock` / `dispose_stock` RPCs | `lib/inventory.js` |

## The security model = your role matrix

Every table has **Row-Level Security (RLS)** turned on. RLS is enforced inside
Postgres, so a user can never see or change a row the rules don't allow — even if
they bypass the app and call the API directly. The rules are a direct port of
`data/perms.js`:

| Role | Modules it can access |
|------|----------------------|
| **owner** | everything (incl. Roles & Access) |
| **pharmacist** | POS, Drugs, Patients, Inventory, Sales, Audit |
| **assistant** | POS, Drugs, Patients |
| **accountant** | Sales, Payroll |
| **storekeeper** | Inventory |
| **delivery** | POS |
| **auditor** | Audit, Inventory, Drugs |

Patient data (`patients`, `patient_meds`) is the tightest scope — only the
`patients` module, only within the same pharmacy. The `audit_log` is **append-only
and hash-chained**: it can be inserted to and read, but never edited or deleted
(enforced by RLS *and* a trigger), so it's tamper-evident for GDPR Art. 5(2).

---

## Setup — the easy path (Supabase dashboard)

### 1. Create the project
1. Go to <https://supabase.com> → **New project**.
2. **Region: `Central EU (Frankfurt)`**. Pick a strong database password and save it.
3. Wait for it to provision (~2 min).

### 2. Run the migrations
1. Open **SQL Editor** in the Supabase dashboard.
2. Open each file in `migrations/` **in order** (`0001` first), paste its contents,
   and click **Run**. Do them one at a time so any error is easy to locate.
   *(Each file is safe to re-run if needed — they use `create`/`insert ... on conflict`.)*

### 3. Load the reference data
1. In the SQL Editor, paste **`seed.sql`** and Run. This loads your pharmacy, the
   drug catalog, suppliers, the role matrix, and CRM campaigns.
2. *(Optional, for a demo only)* paste **`seed_demo.sql`** and Run to get the
   fictional patients/staff. **Never run this on a database that will hold real
   patients.**

### 4. Turn on Auth and create the owner
1. **Authentication → Providers → Email**: make sure email + password is enabled.
   *(Add MFA for staff next — Authentication → MFA.)*
2. **Authentication → Users → Add user**: create yourself (the owner). A `profiles`
   row is created automatically by a trigger.
3. **Link that user to the owner staff record.** In the SQL Editor, run (replace the
   email with the one you just created):
   ```sql
   update public.staff
      set user_id = (select id from auth.users where email = 'you@example.com')
    where role = 'owner';
   ```
   *(If you did **not** load `seed_demo.sql`, insert a staff row instead:)*
   ```sql
   insert into public.staff (pharmacy_id, user_id, full_name, role, employment_role)
   values (
     (select id from public.pharmacies limit 1),
     (select id from auth.users where email = 'you@example.com'),
     'Your Name', 'owner', 'Owner / Pharmacist-in-charge'
   );
   ```

### 5. Prove RLS works (the "done" test)
The roadmap's Phase 2 is done when *"a table only returns rows that user is allowed."*
Verify it:
1. **Authentication → Users**, create a second user, and link them as an `assistant`
   (same `update ... set user_id ...` but `where role = 'assistant'`, after loading
   demo data — or insert a staff row with `role = 'assistant'`).
2. Use the SQL Editor's **"Run as" / impersonation** (or the API with each user's
   token) to confirm:
   - The **owner** can `select * from patients` and `select * from payroll_runs`.
   - The **assistant** can `select * from patients` but gets **zero rows / denied**
     on `select * from payroll_runs` (no payroll module) — that's RLS working.

---

## Setup — the CLI path (optional, once you're comfortable)

```bash
npm i -g supabase            # or: npx supabase ...
supabase init                # creates supabase/config.toml (keep our migrations/ + seed.sql)
supabase link --project-ref <your-project-ref>
supabase db push             # applies migrations/*.sql in order
# then load seed.sql via the SQL editor, or psql with your connection string
```

Set the region to `eu-central-1` when you create the project on the dashboard; the
CLI links to whatever you created.

---

## Connecting the app (that's Phase 3, not now)

When you're ready to wire the React app to this database:
```bash
npm i @supabase/supabase-js --prefix app
```
Create `app/.env` with your project URL + the **anon** key (never the service-role
key in the browser), then replace the `import { DRUGS } from './data/drugs.js'`-style
imports with Supabase queries. The anon key is safe in the browser **because RLS is
doing the protecting** — that's the whole point of Phase 2.

## Regenerating the seeds

The seed files are generated from the app's real data layer so they never drift:
```bash
node supabase/tools/gen-seed.mjs
```

## Honest status

- **Validated:** all 10 migrations + both seeds parse clean against the real
  PostgreSQL grammar (checked with the `pg-query` parser). They have **not** yet
  been applied to a live Supabase instance — that happens when you run the steps
  above on your own project. If a statement errors in the SQL Editor, paste the
  error back and we'll fix the migration.
- **The demo passwords (`1`–`7`) are gone.** Access is now real auth + RLS.
- **Still ahead** (roadmap Phases 4–6): the server-side AI proxy + identifier
  scrub, encryption/backups verification, DPO appointment, and deploying the
  frontend. See the [DPIA](../compliance/Therapion-DPIA.md) open items.
