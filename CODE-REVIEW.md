# Full-app code review — 2026-07-02 (Fable 5, max effort)

Scope: every file under `app/src` (~5,200 lines, 50 files) + the migrations that back them.
Verdict: **the codebase is in good shape** — clean layering (screens → lib/db.js → Supabase),
consistent style, real RLS-backed data access, no security red flags in the client code.

## STATUS: ALL CODE ITEMS RESOLVED (second pass, same day)

Both passes are committed. First pass fixed the frozen expiry clock, the POS demo
auto-seed, the Receiving-tab guards, and the easy lint noise. The second pass cleared
the entire P1–P4 backlog below. `npm run build` green, **eslint: 0 problems** (was 21).

**Update 2026-12-19:** `0013_complete_sale.sql` was applied (plus the 0014 hotfix) and the
atomic dispense is verified live, so nothing from this review is open in code. The one
standing item is a founder action: rotate the weak/shared passwords (owner password was shared
in chat; academy test accounts use a weak shared password) — see
the owner's private handover notes (kept outside the repo).

## What was found → what was done

### P1 — Correctness / data integrity
1. **POS dispense never decremented shelf stock** (nothing touched `shelf_qty` on sale;
   overselling possible). → **`complete_sale` RPC (migration 0013)**: validates stock per
   line, inserts sale + items with SERVER-side prices, decrements `shelf_qty`, logs a
   'dispense' `stock_movements` row per line, writes the sealed audit entry — atomically.
   SECURITY DEFINER + explicit `has_module('pos')` guard, mirroring 0012.
2. **POS "complete" was optimistic-only** (success toast even if the insert failed). →
   `complete()` now awaits the RPC, keeps the basket + shows the server's reason on
   failure, disables the button while dispensing, and refetches the catalog on success.
3. **Dashboard was 100% static sample data** under a "LIVE OVERVIEW" header. → Rewritten
   live: KPIs from completed sales (today's revenue, dispenses+items, owner-only MTD
   profit) + live alert count; stock & expiry alert cards computed from the inventory
   store; activity feed from `listAudit(4)`; Refresh actually refreshes. Static
   `data/dashboard.js` deleted.

### P2 — Privacy / hardening
4. **Encyclopedia "From RX patient" put the patient's name in the case title.** → Titles
   are now condition + age/sex only; the roster is labelled as demo seed data; live
   import deferred to an owner-approved anonymised export (hardening step).
5. **Weak/shared passwords** → still a founder action (see above).
6. **`DosingSchedule.print()` interpolated raw HTML** → all drug/patient fields escaped.

### P3 — Dead/demo UI
7. Dead controls → **Sales "Export CSV"** now downloads the transactions table;
   **Dashboard "Refresh"** works; CRM campaign "Send" replaced with an honest
   "goes live with Phase 4" note; header search box + bell removed (decorative);
   **Landing "Get to know us"** opens a real story modal (verified in the browser).
8. Hardcoded `pregnancyFlags={1}` → live count via `countPregnantPatients()` (HEAD
   count query); chip hides at 0 or when the role can't read patients.
9. CRM KPI tiles (fake 1,284 members etc.) → computed live from the roster (members,
   gold tier, points balance, pregnancy flags).
10. Sidebar chip → shows the signed-in user's name with the role label beneath.

### P4 — Code quality
11. The 10 fetch-on-mount lint findings → **`lib/useLoad.js`** hook ({data, setData,
    loading, error, retry}); adopted by POS, Dashboard, DrugIntelligence, Sales,
    PatientsCRM, Payroll, Roles, Audit, Encyclopedia. Also fixed the Audit
    canAudit-flip edge (fn identity swap → auto refetch) and Encyclopedia's
    default-article effect (derived at render). **eslint: 0 problems.**
12. Dead seed exports deleted (`SALES_KPIS`, `REVENUE_14D`, `TOP_SELLERS`,
    `TRANSACTIONS`, `EMPLOYEES`, `AUDIT_TIMELINE`, `CRM_KPIS`, `data/dashboard.js`,
    perms localStorage fallback `getPerms`/`setPerms`).
13. Ignored `who:` args to `recordAudit` dropped (POS/PatientsCRM/Payroll); unused
    `session` props removed.

### Kept deliberately (not bugs)
- Single-pharmacy assumptions in db.js (first staff row) — revisit for multi-pharmacy.
- Sales 14-day chart keys days in UTC (consistent with `v_sales_daily`); near-midnight
  Amman sales land on the previous bar. Acceptable.
- Procurement card stays a labelled sample until purchase-order records exist.
- "AI online" header chip — branding; becomes literal in Phase 4.

## Explicitly checked and fine

- Zero-leak exam flow (answer key never fetched; `submit_exam` RPC grades server-side).
- Auth/session restore, sign-out cleanup, cross-tab sign-out handling in App.jsx.
- Art. 15/17/20 flows (export JSON, cascade-erase, audit entries with `crit` risk).
- Hash-chain audit writes are fire-and-forget so they can't block dispensing.
- RLS-backed role/nav gating (DB-sourced matrix, owner-locked management modules).
- No secrets in the client bundle beyond the (by-design public) anon key; `.env` gitignored.
