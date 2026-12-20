# Security review — 2026-07-02 (Fable 5)

Threat model: the app is a client-side React bundle that talks straight to Supabase
with a **public anon key**. Anyone on the internet has that key, so the security
boundary is **not** the frontend — it's Postgres **Row-Level Security (RLS) + grants**.
The review focused there, plus secret hygiene and client-side injection.

## Verdict: SOUND. Two integrity holes found and closed (migration 0015).

No way for an anonymous attacker to read or write any business data. The two findings
both require a **logged-in account** and are integrity issues (forging your own data),
not data-exposure — but they matter for the product's promises, so they're fixed.

---

## What was checked ✔

- **RLS is enabled on every table** (0002–0009). Verified one by one: pharmacies,
  profiles, staff, academy_members, role_permissions, suppliers, drugs,
  drug_interactions, patients, patient_meds, sales, sale_items, campaigns,
  stock_movements, payroll_runs, payroll_lines, audit_log, sign_ins,
  teaching_cases, exam_papers, exam_questions, exam_attempts. **None left open.**
- **Anon (logged-out) has no table access** — 0011 grants only to `authenticated`;
  0015 adds a belt-and-braces revoke so a future migration can't leak by omission.
- **Tenant + module scoping** — every business policy is `pharmacy_id =
  auth_pharmacy() AND has_module(...)`. A random new signup resolves to no role →
  sees nothing but their own profile row. Confirmed no cross-pharmacy read.
- **No privilege escalation:** staff writes are owner-only (can't self-promote to
  owner); role_permissions edits are owner-only (can't grant yourself payroll);
  academy membership writes are academic-only (a student can't make themselves an
  academic).
- **Zero-leak exam:** `answer_idx` is academic-only; students read the answer-free
  `exam_questions_public` view; scoring is server-side in the `submit_exam` RPC.
  The key is never selectable by a student. (Hardened further — see Finding 1.)
- **SECURITY DEFINER hygiene:** the auth helpers and RPCs (`has_module`,
  `complete_sale`, `submit_exam`, stock RPCs) pin `search_path` and re-check the
  caller's role/module in the body. No definer view leaks (the two reporting views
  are `security_invoker`; the one definer view is re-gated by its WHERE clause).
- **Append-only logs** (`audit_log`, `stock_movements`): RLS grants no UPDATE/DELETE
  policy **and** a trigger blocks mutation; `audit_log` is SHA-256 hash-chained.
- **Secret hygiene:** real `.env` is gitignored and **never appeared in git history**
  (checked `--all --full-history`). No service_role key, private key, or third-party
  secret anywhere in tracked files. The only key in the bundle is the anon key
  (public by design).
- **Client-side injection:** no `dangerouslySetInnerHTML`, `eval`, or `new Function`.
  The single `document.write` (the printable dosing schedule) has all interpolated
  drug/patient fields HTML-escaped.

## Findings closed (migration 0015 — apply it)

1. **Students could forge exam scores (integrity).** `exam_attempts` granted direct
   `INSERT` to authenticated members and the policy only checked `student_id =
   auth.uid()` — so a student could skip the exam and POST `{score:100}`. **Fix:**
   revoke client write on `exam_attempts`; scores now come *only* from the
   `submit_exam` RPC (SECURITY DEFINER, unaffected).
2. **Staff could forge "who did it" in the audit log (non-repudiation).** Any staffer
   could insert an audit row with an arbitrary `actor_name`. **Fix:** a BEFORE-INSERT
   trigger stamps the actor from the authenticated session and ignores the client's
   value, running before the hash-chain trigger so the seal covers the true actor.
   (Bonus: stock-movement audit rows now get a real actor name too.)
3. **Defense-in-depth:** explicit `REVOKE ALL ON ALL TABLES ... FROM anon` + default
   privileges, so logged-out requests can never touch a table even by future mistake.

## Founder actions (Supabase dashboard — can't be done in SQL)

Ranked. #1 is required to apply the fixes; the rest close the remaining
attack surface before real patient data (roadmap harden step).

1. ~~**Apply `supabase/migrations/0015_security_hardening.sql`**~~ ✅ DONE + **verified live
   2026-07-02**: forged exam-score POST → 403 permission denied; forged audit actor_name →
   DB overwrote it with the real signed-in user (trigger works).
2. ~~**Disable public sign-ups**~~ ✅ DONE — **verified live 2026-12-19** (the project's public
   auth-settings endpoint reports `disable_signup: true`). To re-check or change: Authentication
   → Sign In / Providers → Email → "Allow new users to sign up".
3. **Rotate the weak/shared passwords** — owner password was shared in chat once; academy test
   accounts use `12345678`. Authentication → Users → reset. ← UNCONFIRMED as of 2026-12-19
   (can't be checked from outside). That password is recorded in this repo's history, so
   rotation is the only real fix — do it before granting repo access to anyone new.
4. ~~Enable leaked-password protection~~ — **SKIPPED**: it's a Pro-plan feature and the project
   is on the free tier. Not a hole (it only rejects known-breached passwords); #2 + #3 are the
   real protections. A min-length password policy is still free to set if desired.
5. **Enable MFA** for staff (already on the roadmap harden step).
6. **Repo visibility:** the anon key is in the committed `Therapion-app.html` and the
   built bundle. That's fine by Supabase's model (RLS is the wall), but if the GitHub
   repo is public, bots will find the key and probe the auth endpoint — which makes
   #2–#4 above the things that actually keep them out. Consider keeping the repo
   private until launch.

## Not changed (by design, noted for the record)

- POS staff can insert a `sale` directly (within their role; fully audited). Not an
  escalation — a pharmacist recording a sale is their job.
- The anon key being in the client is unavoidable for any client-side app; hiding it
  is not the defense — RLS is, and it holds.
