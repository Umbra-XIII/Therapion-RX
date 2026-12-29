# Therapion working playbook for AI agents

Written by Claude Fable 5 (2026-07-12), status updated by OpenAI Codex (2026-07-25), as a handoff for **every** agent that works on this
repo — Claude (Opus 4.8 etc.), OpenAI Codex, or any other. These rules are the project's
law regardless of which model you are. This file travels with the code; a machine-local
copy also lives in the Claude assistant's persistent memory. If they ever disagree, the
newer one wins — keep both updated. Project status always lives in `PROGRESS.md` (the
RESUME pointer at the top). **Project lead: Anas Nweiran** (GitHub `Umbra-XIII`). Anas
makes the project decisions and leads all current development. Therapion is owned by Anas
Nweiran and his co-founder. Wherever this file says "founder" about a decision or an action,
read "the project lead, Anas". Since 2026-12-23 Anas and the co-founder are both
Owners of the Supabase organization "Therapion" and both have Owner logins in the app.

## 0) Prime directives (never violate)

1. **Resume ritual, every session:** `git pull` → read the RESUME pointer at the TOP of
   `PROGRESS.md` (don't read all 700+ lines first — the pointer + newest entries are enough)
   → then act. Chat sessions are not shared or kept; this repo IS the continuity. If it isn't
   committed and logged, it didn't happen.
2. **Minimal changes matched to existing style.** This codebase has a strong idiom. Extend
   it; don't refactor, don't add dependencies, don't "improve" working code unasked.
3. **Verify in the browser preview BEFORE saying done.** Never claim something works from
   a green build alone. Evidence or it's "build-verified only" — say which.
4. **After each step: commit + update PROGRESS.md** (move the RESUME pointer, add a
   dated log entry) **+ regenerate `Therapion-app.html`** when app code changed. **Push only
   when Anas says "upload".** End every
   commit message with a Co-Authored-By line naming your model, so the git trail shows who
   did what (Claude sessions: `Co-Authored-By: Claude <model> <noreply@anthropic.com>`;
   Codex/other agents: your equivalent). Standing authorization exists to commit for
   this project; uploading (push) waits for Anas's "upload".
5. **Do NOT start Phase 4 (AI).** It is deliberately LAST. If a feature request smells like
   AI, build the honest non-AI version (or a stub) and note it on the Phase-4 wishlist.

## 1) What this is

Therapion = pharmacy management app (Therapion RX: POS w/ Rx-AI safety, Drug Intelligence,
Patients & CRM w/ GDPR, Inventory/Warehouse, Sales, Payroll, Roles, Audit, Sourcing) + an
AI Academy (Case Generator, Exam Engine, Encyclopedia, My Cases). First market Jordan/MENA.
The owner, Anas Nweiran, is a pharmacist and a non-engineer who builds with AI tools; gives
features **wave by wave, one at a time**. Goal: best pharmacy Rx system + best case
generator in the world. Direct competitor: **Aumet "Pulse"** (aumet.com, Jordan) — pharmacy
OS + marketplace with pharmacy-to-pharmacy surplus resale + AI purchasing; use it as the
reference when speccing the Marketplace/Sourcing waves.

- Frontend: `app/` — Vite 8 + React 19 + lucide-react. Run: `npm run dev --prefix app`.
- Backend: LIVE Supabase, Frankfurt, project ref `zhccqkkruseswjqsabdb`. Migrations
  0001–0020 are applied (0020 applied and verified 2026-12-29). `app/.env` (gitignored)
  holds URL + anon key.
- Repo is PRIVATE — keep it that way until launch.
- Docs in repo root: `PROGRESS.md` (the log + RESUME pointer), `DECISIONS.md` (why features work the
  way they do; read the entry before changing one, add an entry for each new choice), `IDEAS.md` (features
  Anas wants later), `CODE-REVIEW.md`,
  `Therapion-Architecture-Roadmap.md`, `compliance/Therapion-DPIA.md`.
- Root `Therapion.html` = the OLD pre-React prototype (reference only — NEVER write onto it).
  `Therapion-app.html` = the generated single-file export of the live app (regenerate it).

## 2) Architecture invariants (the shape of the code — keep it)

- **Layering: screens → lib → `lib/db.js` → Supabase.** ALL DB access goes through
  `app/src/lib/db.js` mapper functions. Screens never import the supabase client directly.
- **No router library.** `RxApp.jsx` / `AcademyApp.jsx` hold a `route` state string keyed to
  `data/nav.js` / `data/academy-nav.js`. New screens = new nav entry + a case in the switch.
- **No chart/state libraries.** Charts are small inline SVGs (`Bars`, `Sparkline`). State is
  React + module-level stores (`lib/inventory.js` uses `useSyncExternalStore`).
- **Fetch-on-mount = `lib/useLoad.js`** ({data, setData, loading, error, retry}) + shared
  `RetryNotice` for failures. Don't hand-roll useEffect fetching — eslint is at 0; keep it 0.
- **Design system:** `theme.js` `g` token object + CSS vars in `index.css` (dark default +
  `.theme-light`), `glass` cards, `Card/CardHeader/KpiTile/Chip/StatusBadge` primitives in
  `components/ui.jsx`/`atoms.jsx`, Orbitron/Chakra Petch fonts, gradient accents. The founder's
  taste: numbered "stations" on the dashboard, clearly-bounded color-coded Panels (signature
  strip + icon badge + bold title + live count), glowing brand elements. Match it.
- **Stubs are honest:** future features render as real pressable tiles that toast
  "arrives in a later wave" — never fake data under a "LIVE" label.
- **Role/nav gating** comes from the DB (`role_permissions` via `getRolePermissions`);
  new real modules eventually need an `app_module` enum value + matrix rows (see the note
  in `data/perms.js`). Client-only routes (Marketplace, Ph Business, Settings, Sourcing)
  are fine as pass-through until their features land.
- **Sourcing** owns Suppliers & PO (moved OUT of Inventory — don't put them back).

## 3) The security model (the part you must not get wrong)

The client bundle is public and the anon key is public **by design**. The ONLY security
boundary is **Postgres RLS + grants**. Everything client-side is UX, not security.

When you create ANY new table/view/function, replicate the established pattern:
- `enable row level security` + policies scoped `pharmacy_id = auth_pharmacy() AND
  has_module('<module>')` (helpers are SECURITY DEFINER, in migration 0002).
- Explicit `GRANT` to `authenticated` (Supabase does NOT auto-grant raw-SQL tables — the
  0011 lesson) and keep `anon` revoked (the 0015 belt-and-braces).
- Append-only where it's a log (`deny_mutation()` trigger + no UPDATE/DELETE policy).
  `audit_log` is SHA-256 hash-chained; the actor is stamped server-side by trigger (0015) —
  never trust a client-sent actor.
- SECURITY DEFINER functions: pin `set search_path = public, extensions` (the `extensions`
  part is the 0014 pgcrypto/`digest()` lesson) and re-check `has_module()` INSIDE the body.
- Sensitive reads (exam answer keys) stay server-side; grade/score via RPC only
  (`submit_exam`, `complete_sale` are the templates — atomic, server-priced, audited).

**Migration workflow:** the agent cannot touch the Supabase dashboard or SQL editor. Deliver
new schema as the next numbered file in `supabase/migrations/` (**next = 0021**),
tell the project lead exactly what to run, and make the app **degrade gracefully until applied** (the POS
`complete_sale` legacy-fallback pattern). RLS test recipe for the SQL editor (one Run =
one transaction): `set local role authenticated; select set_config('request.jwt.claims',
'{"sub":"<uuid>"}', true);` + the probe query.

**Founder-only actions — remind, never attempt:** disable public sign-ups (Auth → Email →
"Allow new users to sign up" OFF) (done). **Status 2026-12-19:** public sign-ups are DISABLED
(verified live via the public auth-settings endpoint). The
Academy test accounts use a simple shared password, for testers.
Leaked-password protection is Pro-only → skipped. MFA belongs to the harden step.

## 4) Verification discipline (how "done" is earned)

- `npm run build --prefix app` must pass and **eslint must stay at 0**.
- `npm test --prefix app` must pass (243 tests, about 20 seconds, works offline). The database tests build
  a PostgreSQL copy in memory from `supabase/migrations`; they never reach the live project. A new rule or
  a bug fix comes with a test. Known problems are marked `it.fails` in `app/tests/`: when you fix one,
  change it to `it`. The tests do not replace the browser check or Anas trying the feature.
- Verify in the preview: `.claude/launch.json` has `therapion-vite` pinned to **:5180
  --strictPort** (another session may hold :5173).
- **Authenticated screens:** the agent doesn't have the founder's password. If the preview
  still holds an owner session, use it; if not, verify what you can and say plainly
  "authed flows are build-verified only — founder should click X and expect Y".
  Never fabricate a login. A dev-server restart loses the session.
- Preview gotchas (all learned the hard way): screenshots sometimes hang/time out on this
  app — fall back to DOM reads/accessibility tree/JS eval; `requestAnimationFrame` does NOT
  fire in a backgrounded tab (use `setTimeout` in evals); read post-render state in a
  SEPARATE eval (same-tick reads are stale); stale HMR errors linger in the console after
  edits — only fresh errors after a hard reload count.
- The live DB contains real immutable verification rows (sales, audit entries) — expected;
  don't "clean them up" (append-only anyway).

## 5) Git + docs workflow

- `git add -A` → commit (Co-Authored-By line) after every meaningful step;
  `git push` only when Anas says "upload".
- `PROGRESS.md` is the changelog AND the resume file: keep the `>>> RESUME / NEXT STEP <<<`
  block at the very top current — the next session resumes from it. Dated bullets below
  it, newest first.
- `Therapion-app.html` (repo root, ~800 KB) = the built app inlined into ONE double-clickable
  file (inline CSS into `<style>`, JS into an inline `<script type="module">`, emblem PNG as
  data: URI in favicon + in-app `<img>`). Regenerate after each change batch with
  `npm run build --prefix app` then `node tools/export-single-file.mjs` (committed
  2026-12-19; verified to reproduce the committed export byte-for-byte). CRITICAL if you
  ever touch that script: inject the minified JS by `indexOf`+`slice`, NEVER `String.replace`
  (`$'`/`` $` `` expansion corrupts it — once produced a 3.7 MB 24×-duplicated file).

## 6) Environment gotchas (Windows)

- Shell is PowerShell 5.1: no `&&`/`||`, UTF-16 default (`-Encoding utf8` when writing files
  other tools read), `Remove-Item -Confirm:$false`. A Bash tool exists for POSIX syntax.
- Write source files with the agent's Write/Edit tools — they do clean UTF-8 (the app is
  full of ·, →, β; mojibake is a real risk via shell redirection).
- Never name a PowerShell helper function `R` (alias collision with Invoke-History).

## 7) WHERE WE ARE + what comes next (the founder's chosen order)

**Numbering decoder — don't get confused:** `Therapion-Architecture-Roadmap.md` numbers
phases 0–6 (0–3 all DONE: repo, React app, backend, data wiring). The FOUNDER then chose a
different order for the rest: features/edits first → real data → harden (=doc Phase 5) →
deploy (=doc Phase 6) → **AI proxy (=doc Phase 4) deliberately LAST**. When anyone says
"Phase 4" in this project they mean the AI phase, and it comes at the END. The steps below
are the authoritative sequence and fold in every item from the doc's Phases 4–6.

**NOW — Intermediate phase between 3 and 4, "Act 2": app features/edits, wave by wave.**
Wave 1 (dashboard stations, nav reorder, Sourcing split, AI QA Audit panels) is SHIPPED.
Wave 2 item 1 (**Settings + guided pharmacy setup**) is SHIPPED in commit `40f76e6`:
six owner-managed stations live in `app/src/screens/rx/Settings.jsx`; DB mapping is in
`app/src/lib/db.js`, the migration-aware device-draft fallback is in `app/src/lib/settings.js`,
and migration 0016 extends
the tenant-root `pharmacies` row. 0016 was applied on 2026-12-23, so saves now go
pharmacy-wide (the device-draft fallback remains for databases without it).
The authenticated owner flow, validation, reload persistence, compact layout, lint and build
were verified. **Do not reimplement Settings.** **0016 is applied on the live DB (verified 2026-12-23:
`pharmacies.branch_name` exists); a signed-in Settings save is not yet re-tested.** The owner (Anas)
explicitly authorizes the next item, likely Ph
Business, Ph Mall/Marketplace specifics, or PR/PO flows.
Ask for the specific list; build one thing at a time; keep
"details later" items as honest stubs. For Marketplace/Sourcing waves, surface the Aumet
feature map (esp. pharmacy-to-pharmacy surplus resale — it monetizes our expiry-watch data).

**Step 2 — Real operating data.** Founder creates real staff auth users + rows, real
salaries, real inventory counts. Gotcha from last time: when linking auth users to
`staff`/`academy_members`, an email sub-select that doesn't match yet inserts `user_id=NULL`
and login then fails with "no record linked" — verify the link row after creation. Real
PATIENT data (PII/Art.9) should WAIT until step 3 hardening is done — say so if asked.

**Step 3 — Harden for production** (= doc Phase 5; gate before real patient PII): founder's
two pending dashboard actions if still open; MFA for staff (app-side enrollment flow via
supabase-js `auth.mfa.enroll/challenge/verify` + gate RX login on it); password min-length
policy (free tier allows it); finish DPIA open items in `compliance/Therapion-DPIA.md`
(retention jobs, processor list, one-page incident/breach plan); **backups** — verify what
the current Supabase plan actually includes and tell the founder honestly (daily backups/
PITR are plan-dependent; upgrading is a founder decision before real data); **DPAs/SCCs**
signed with vendors (Supabase; later Anthropic for Phase 4) + **appoint a DPO** — legal/
paperwork items: remind + draft, the founder executes; a fresh security pass over any
tables/functions added since 0015 (grants/RLS/append-only); rate-limit sign-ins (Supabase
auth settings); ideally an external pen test / security review before real patients.
Complete `compliance/Before-Real-Patients.md` before any real patient data.

**Step 4 — Deploy live** (= doc Phase 6, "deploy & operate"). Host `app/` as a real URL
(Vercel/Netlify/Cloudflare Pages — any static host; recommend one but the founder picks;
all have free tiers, auto-HTTPS, and deploy-on-push from GitHub which fits our
commit-then-upload workflow). Needs: build command `npm run build --prefix
app`, output `app/dist`, env vars `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` set in
the host's dashboard (never commit them), SPA fallback rewrite (all routes → index.html —
the app is client-routed). In Supabase: add the new domain to Auth → URL Configuration
(Site URL + redirect list). Keep the repo private; the deployed bundle exposing the anon
key is fine (RLS is the wall). **Operate:** staging vs production — at minimum use the
host's preview deployments as staging before promoting; a separate staging Supabase
project is the fuller option (founder decision, costs setup effort); add basic
monitoring/alerts (host analytics + Supabase dashboard logs; report options, keep it
simple). After deploy, re-verify login + one dispense end-to-end on the live URL. Done =
real users hit a live, monitored URL. `Therapion-app.html` stays as the offline
double-click artifact.

**Phase 4 — real AI, LAST.** When steps 1–4 are done, REMIND the founder of their wishlist:
AI drug scheduling; AI QA auditing + expiry-watch + activity; POS Rx-AI checking every
item; Academy Case Generator + Encyclopedia on a real LLM. Architecture is already decided
(DPIA option 2): **Supabase Edge Functions as the AI proxy** — Anthropic API key lives
server-side in Edge Function secrets, NEVER in the client bundle; scrub patient identifiers
**server-side** before any prompt (DPIA requirement); sign the AI vendor's processor
agreement/DPA + SCCs (founder paperwork — remind); log AI calls to `audit_log`; enforce
module/role checks in the function. Done-when (from the roadmap doc): the browser never
sees the AI key, and prompts are scrubbed on the server. Before writing any AI code, check
current Claude model ids/pricing — default to the newest models, don't hardcode stale ones.
Keep AI features degradable: if the Edge Function is down, the app falls back to the
current non-AI behavior with an honest notice.

## 8) How to work with the project lead

**Building**
- Work on one feature at a time. Correct and safe comes first, then speed and polish.
- Ask first about pharmacy rules, stock and money. Build screens first, then adjust them.
- Research each pharmacy rule for Jordan and show the source. Anas confirms it before it goes in.
- Decide small design details yourself. Fix small problems and mention them. Ask about big ones.
- If an idea seems wrong, say so once, with reasons and a better option. Anas decides.
- A feature is finished when it works with saved data, has been tested with screenshots, and
  Anas has tried and approved it.

**Goals for every feature:** prevent dispensing errors, save time at the counter, control stock
and money, and teach pharmacists. If they clash, safety wins.

**Communication**
- Write in English. Keep answers short, with details on request. Explain technical terms as
  they come up.
- Start each session with one line on what is still open.
- Time available: under 5 hours a week for now, and more than 15 if paid part-time work on the
  project starts.

**Staying in sync**
- Read the top note in PROGRESS.md before starting. Before stopping, update it with what is
  done, waiting and next.
- Anas shouldn't have to repeat what another session did.

**Reporting**
- Write plain facts in the files, and check how they read to a stranger.
- Call something done only after Anas has seen and approved it.
- Keep messages short, and ask one thing at a time.

**Never without asking Anas:** upload to GitHub, change the live database, delete data, touch
Therapion-P, add a pharmacy rule, or spend money.

**Both co-founders agree on:** money, ownership, deleting data and going live.

## 9) Model-to-model advice (Fable 5 → whoever reads this)

- **Read the pointer, not the archive.** PROGRESS.md is 700+ lines; the top RESUME block +
  the newest dated section carry the state. Grep the rest on demand.
- **Parallelize your reads** (docs + git status in one batch); the resume ritual should
  take ~2 tool rounds, not ten.
- **Don't trust your own summary of the code — open the file.** This app has patterns
  (useLoad, Panel, db.js mappers) that look standard but have local twists.
- **State your evidence.** "Verified live: X clicked, Y appeared, 0 console errors" or
  "build-verified only". The founder relies on that distinction — it has caught real bugs
  (the shelf-stock staleness came from a founder report; the DB was right while the UI
  lied; the fix was refetch-on-mount + refresh-after-dispense).
- **When something fails live, suspect the seam, not the layer.** Every production bug so
  far lived at a seam: search_path × pgcrypto (0014), grants × raw-SQL tables (0011),
  module store × server truth (staleness), insert-time sub-select × timing (NULL user_id).
- **Log what surprised you** in PROGRESS.md the moment it costs you >15 minutes — that's
  how this playbook got written.

## 10) Multi-agent etiquette (Claude + Codex + anyone else on the same repo)

The founder may hand tasks to different agents (Claude sessions, OpenAI Codex, others).
The repo is the single source of truth; these rules keep you from trampling each other:

- **Pull before you touch anything; commit before you stop.** Another agent may have shipped
  since your last look. Never work on a stale checkout; never leave finished work uncommitted.
  Push only when Anas says "upload".
- **Uncommitted changes you didn't make = another agent's work-in-progress.** Do NOT
  overwrite, revert, stash, or "clean up" a dirty working tree you don't recognize. Stop
  and ask the founder which work should win.
- **Never force-push, rebase published history, or delete branches you didn't create.**
  `main` moves forward only.
- **PROGRESS.md is the shared logbook.** Every session — whichever model — adds its dated
  entry and moves the RESUME pointer. Name your model in the entry so the trail shows who
  did what. If you change how something works, update the relevant doc (this file,
  CODE-REVIEW.md) in the same commit.
- **Writing rule:** write project documents as plain, true facts. Discuss wording changes in
  chat, not inside the files.
- **One task, one agent.** If PROGRESS.md's RESUME pointer says another agent is mid-task
  on X, don't also do X — pick up only what the founder explicitly hands you.
- **Same bar for everyone:** eslint 0, build green, verified-in-browser (or say
  "build-verified only"), minimal diffs in the existing style, RLS pattern on any new
  table, migrations numbered sequentially (check `supabase/migrations/` for the current
  highest number before claiming one — another agent may have taken it).
