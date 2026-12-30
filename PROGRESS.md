# Therapion prototype — change batch (started 2026-06-13)

## >>> RESUME / NEXT STEP (updated 2026-12-30)  —  ▶▶ Project lead: Anas Nweiran (`Umbra-XIII`). Therapion is owned by Anas Nweiran and his co-founder. Repo: `Umbra-XIII/Therapion-RX` (private). Audit 2026-12-23: install, lint, build, npm audit (0 issues) and dev server all pass. Anas and the co-founder are both Owners of the Supabase organization and both have Owner logins in the app. Migrations 0001–0020 applied. Audit 2026-12-26 done; its problems are being fixed one by one. Problem 1 (red warnings: Remove, Hold or Continue; migration 0017) was tried and accepted by Anas on 2026-12-28; it is in the repo and 0017 is on the live database. Anas signed in on the live app as owner on 2026-12-28 and approved the warning on the cash screen; Remove was then used on the live database and recorded correctly; Hold and Continue have not been used there yet. The reasons for the design are in `DECISIONS.md`. Stock per batch and the block on expired medicine (migration 0018, `DECISIONS.md` entry 2) and the Inventory search were tried in a trial file and accepted by Anas on 2026-12-28; they are in the repo and, with Anas's approval, 0018 is on the live database since 2026-12-28. Anas then received, dispatched and sold a new batch in the live app and approved it; the records and totals were checked. Write-off has not been used on the live database yet. Allergies from a list, asked at every sale (migration 0019, `DECISIONS.md` entry 3), were tried in a trial file and accepted by Anas on 2026-12-28; they are in the repo and, with Anas's approval, 0019 is on the live database since 2026-12-28; no sale has been made there with it yet. The next step in this area, penicillins and cephalosporins warning for each other with one question about the last reaction (migration 0020, `DECISIONS.md` entry 4), was tried and accepted by Anas on 2026-12-29 for now, and is flagged for review because no Jordanian guideline was found; it is in the repo and 0020 is on the live database since 2026-12-29. Ideas for later are in `IDEAS.md`. Still open: patient-erasure defect (fix = migration 0021, awaiting approval), a signed-in Settings save test, Academy screens not checked. The 7-point document review is complete and uploaded. Before real patient data: `compliance/Before-Real-Patients.md`. Automated tests since 2026-12-29 (`npm test --prefix app`, 243 tests; 7 of them mark known problems that are not fixed yet). Next migration = 0021. On 2026-12-30 Anas said that this is a prototype under development, and that the remaining fixes are for later. Next, when Anas asks: the remaining audit problems, then the first feature Anas authorizes (candidates: purchase requests/orders, Ph Mall, Ph Business) ◀◀
- **Privacy document: controller (2026-12-30, Claude Opus 5.6):** `compliance/Therapion-DPIA.md` now names
  the two co-founders as owners. No company is registered yet; when one is, its name goes there. The
  app did not change.
- **AI texts stay as they are (2026-12-30, Claude Opus 5.6):** the app names AI features that are planned
  and not connected yet. Anas decided to keep these texts: everything is under development, and the
  medical AI will manage the dosing schedule. The plan for the Academy's cases is in `IDEAS.md` entry 2.
  The app did not change.
  For later: choosing a topic without a sample case (for example Renal) in the case generator shows and
  saves the cardiovascular case under that topic; until the medical AI does it, the dosing schedule
  follows the doses per day only and does not separate medicines, although its text says so; the first
  page is cut off on the right on a phone.
- **Automated tests (2026-12-29, Claude Opus 5.6):** asked for by Anas. `npm test --prefix app` runs 243
  tests in about 20 seconds: the app rules (`app/tests/rules`), the database rules on a PostgreSQL copy
  built in memory from migrations 0001–0020 (`app/tests/db`: every role, sales, red warnings, batches,
  audit chain, exams, two pharmacies), and the real screens on that copy (`app/tests/screens`: the cash
  screen from click to saved sale, receiving, an exam, and every screen for every role). They need no
  internet and cannot reach the live project. Checked by breaking 14 rules on a scratch copy, one at a
  time: the tests noticed all 14. New development tools (not part of the app that users load):
  `vitest`, `@electric-sql/pglite`, `jsdom`.
  Fixed on the way: an interaction between two drugs in the basket was listed twice in the clinical
  window (`lib/safety.js`; the red warning was already shown once), and `supabase/seed.sql` did not load
  on a new database since migration 0016. `supabase/tools/gen-seed.mjs` does not run (it imports a list
  that is no longer in `data/audit.js`); not fixed.
  Known problems, marked `it.fails`: erasing a patient with past sales fails; the monthly totals in
  Sales stop at the last 50 sales; the dosing schedule prints the morning for an evening medicine, and
  fixed times for a medicine taken when needed; and, new, the owner of a second pharmacy could read and
  change this pharmacy's staff, salaries and settings (policies on `staff` and `pharmacies`, migration
  0002). There is one pharmacy today, so nobody can use the last one yet; it must be fixed before a
  second one is added. Lint 0, build green, export regenerated. Uploaded the same day. No live database change.
- **Migration 0020 applied (2026-12-29, Claude Opus 5.6):** run in the SQL Editor of "Therapion RX 2"
  after Anas accepted the rule (checksum-matched to the file): "Success". Checked on the live database:
  the functions are the same as in the tested copy and closed to direct calls, and the counts of sales (7),
  sale lines (7), patients (1), red warnings (9), batch lines (15) and audit rows (23) did not change.
- **Penicillin rule accepted and flagged, first idea written down (2026-12-29, Claude Opus 5.6):** Anas
  accepted the rule below for now and asked to flag it, because it should follow what Jordan adopts. The
  flag, the reason and how to clear it are in `DECISIONS.md` entry 4. New file `IDEAS.md`: a plus button
  at the cash screen that opens the patient's window and returns to the same sale.
- **Penicillins and cephalosporins warn for each other (2026-12-28, Claude Opus 5.6):** Anas asked to
  follow the guidelines, and to keep it quick because patients cannot judge how severe a reaction was.
  When a penicillin allergy meets a cephalosporin, or the reverse, the red warning asks one question
  with a list of signs. Yes or "doesn't know" keeps it red; "none of these" makes it a yellow note. The
  answer is kept in the profile or on the sale. A normal sale gets no extra question. Tested: 294 allergy
  lists give the same warnings in the app and the database, sales as pharmacist, assistant and delivery, the
  browser at desktop and phone width; lint 0, build green. The catalog has no cephalosporin yet, so
  the trial file adds Zinnat as trial data. The planned erasure fix and the TRUNCATE clean-up move to 0021.
- **Migration 0019 applied (2026-12-28, Claude Opus 5.6):** run in the SQL Editor of "Therapion RX 2"
  with Anas's approval (checksum-matched to the file): "Success". Checked on the live database: the
  functions are the same as in the tested copy, only signed-in staff can call them, and the counts of
  sales (7), sale lines (7), patients (1), red warnings (9) and audit rows did not change.
- **Allergies from a list, asked at every sale (2026-12-28, Claude Opus 5.6):** asked for by Anas (audit
  1.1 and 1.6). Allergies are chosen from eight drug groups and the catalog's ingredients, with "Did you
  mean" for spelling mistakes; anything else is kept and shown as not checked. A sale without a known
  answer asks one question (no known allergies, choose, could not ask) and cannot finish without it;
  this covers walk-ins and delivery staff. A profile keeps the answer and can be corrected at the cash
  screen and in Patients. Migration 0019 repeats the check on the server, keeps the answer on the sale
  and logs changes to a profile. A sale on hold whose patient the user cannot see is now saved under
  that patient, so the profile is checked; before, it was saved as a walk-in. Tested on a local Postgres copy as
  owner, assistant and delivery, 760 allergy and drug pairs with the same result in the app and the
  database, and in the browser with and without 0019; lint 0, build green. Anas tried a trial file and
  accepted it.
- **Finding drugs, readable lists, clearer batch note (2026-12-28, Claude Opus 5.6):** asked for by
  Anas after trying the stock-per-batch trial. Inventory has one search bar that
  looks in the drug name, strength, ingredient, class, category, form, barcode, supplier, batch number
  and expiry (2027-02 or 02/2027), and highlights the matching letters in every result; a match that is
  not on the line is written under the drug name. Drug-name matches come first. The search is in
  `lib/find.js`. Storage text, receiving date and quantities do not bring up results. It comes with lists for category, Rx/OTC and supplier in All stock, Dispatch, Receiving and
  Expiring & Quarantine, plus quick buttons with counts. Categories are worked out from the drug class
  (`categoryOf` in `data/drugs.js`). Receiving now starts at "Choose a drug"; before, the first drug
  was already chosen. The opened dropdown lists were white with pale text in dark mode; the fix is in
  `index.css` and covers every list in RX and the Academy. At the cash screen the batch note is a box:
  cyan for one batch, amber with the quantity per batch when units come from more than one, and it says
  when units are missing on the shelf. Tested in the browser in dark and light mode, every list read,
  phone width checked; lint 0, build green. No database change.
- **Migration 0018 applied (2026-12-28, Claude Opus 5.6):** run in the SQL Editor of "Therapion RX 2"
  with Anas's approval (checksum-matched to the file): "Success". Checked on the live database: 14
  drugs became 14 batch lines with the same totals (shelf 899, warehouse 2877), no mismatch; row
  counts unchanged (6 sales, 6 items, 20 audit rows, 9 red warnings); RLS on, signed-in users can only
  read `drug_batches` and cannot write stock on `drugs`; the functions are closed to anon. Past expiry
  and not sellable until a new batch is received and dispatched: Augmentin, Ciprobay, Eltroxin,
  Klacid, Marevan, Zestril, Zithromax. The same day Anas received a new Zestril batch in the
  live app, dispatched it and sold one unit: the sale recorded the new batch and its expiry, not the
  expired one, and all totals agree. Not yet used on the live database: write-off.
- **Stock per batch, no sale of expired medicine (2026-12-28, Claude Opus 5.6):** asked for by Anas.
  Every batch is its own line under its drug (`drug_batches`), with expiry, quantities, supplier and
  receiving date; receiving asks for batch and expiry; dispatch and sales take the batch that expires
  first, and `sale_items` keeps the batch; write-off now removes the stock (before, it removed
  nothing). Expired stock is refused for every role. `drugs` keeps the totals through a trigger, and
  signed-in users can no longer write the stock columns directly. Also fixed: the decision timer now
  restarts when a removed drug is scanned again; an older notice no longer hides a newer one in
  Inventory. Tested on a local Postgres copy: owner, pharmacist, assistant and delivery, a second
  pharmacy (sees nothing), four sales at once on the last units, 0018 run twice; and in the browser
  with and without 0018. Lint 0, build green. With 0018 live, the 7 trial drugs that are past
  their expiry cannot be sold until a new batch is received and dispatched. Receiving in an older copy
  of the app stops working then, because it does not send an expiry. The unused TRUNCATE right on
  `sales`/`sale_items` moves to 0020.
- **Red warnings: Remove, Hold or Continue (2026-12-28, Claude Opus 5.6):** decided by Anas after a
  research review; the reasons, the rejected options and the signs for changing it are in
  `DECISIONS.md` entry 1. The warning shows in the basket at the scan. Remove is one tap; Hold saves
  the sale with the patient's name and next step; Continue is for the owner or a pharmacist, with one
  answer per warning, or an emergency answer that is written later. Audit has a "Red warnings" history
  (risk, outcome, answer, seconds, short, copied and missing answers), and the Dashboard shows missing
  answers. Migration 0017 now adds `red_warnings`, `held_sales` and their functions. Tested on a local
  Postgres copy as owner, pharmacist, assistant and delivery, with and without 0017; lint 0, build
  green. Anas tried a trial file and accepted it. With Anas's approval, `0017_red_warning_lock.sql` was
  pasted (checksum-matched to the file) into the SQL Editor of "Therapion RX 2" and applied: "Success".
  Verified on the live database: both new tables exist with RLS on and only SELECT for signed-in users,
  the functions are closed to anon, direct inserts into `sales`/`sale_items` are closed, one
  `complete_sale`, row counts unchanged (5 sales, 5 items, 11 audit rows). `Therapion-app.html`
  regenerated. Anas then signed in as owner (new password set the same day) and opened the cash screen; the new
  reads returned 200. NOT yet tested on the live database: recording a Remove, Hold or Continue.
  Found (not fixed): the live patient's allergy is typed "penicillens", which does not match
  "Penicillin", so no allergy warning shows (audit 1.1). Signed-in users also hold the unused
  TRUNCATE right on `sales`/`sale_items` (the app cannot call it); remove it in 0020.
- **Red-warning lock (2026-12-26, Claude Opus 5.6):** rule from Anas: only the owner or a pharmacist
  may continue a sale after a red safety warning, with a typed reason. Migration
  `0017_red_warning_lock.sql` makes `complete_sale` work out the red warnings itself, refuse the sale
  without an allowed role and a reason, and record both; direct
  inserts into `sales`/`sale_items` are closed. POS shows assistants and delivery staff a "Sale
  stopped" notice. `getMyStaff` now asks for the signed-in user's own row, because the lock depends
  on the right role. Tested on a local Postgres copy as owner, pharmacist, assistant and delivery
  (database calls and browser, 0 console errors); lint 0, build green. Extended on 2026-12-28 (entry
  above) before it was applied.
- **Legal checklist (2026-12-26):** `compliance/Before-Real-Patients.md` lists what must be done
  before real patient data, including a lawyer checking the DPIA against Jordan's Personal Data
  Protection Law No. 24 of 2023. Current focus: app features.
- **Ownership (2026-12-23):** Therapion is owned by Anas Nweiran and his co-founder. Anas leads the
  project and makes its decisions.
- **Shared database + Settings migration (2026-12-23, Claude Opus 5.5):** Anas and the co-founder
  are now both Owners of the Supabase organization "Therapion" (one shared database, "Therapion RX 2";
  Therapion-P untouched). Read-only check: Anas's app login was already `owner`, active and linked,
  so no role change was run. With Anas's approval, `0016_pharmacy_settings.sql` was pasted
  (checksum-matched to the file) into the SQL Editor and applied: "Success". Verified: `branch_name`
  = Main Branch, receipt header set, RLS still on for pharmacies and staff, anon has no grants on
  pharmacies, REST as anon still 401, dev server 200. NOT yet tested: a signed-in Settings save.
  Found (not fixed): the sales→patients link is `FOREIGN KEY (pharmacy_id, patient_id) … ON DELETE
  SET NULL` while `sales.pharmacy_id` is NOT NULL, so erasing a patient who has sales would fail;
  0 patients have sales today. Fix = migration 0017 using `ON DELETE SET NULL (patient_id)`, pending
  owner approval. Recorded that the Academy test accounts keep their simple shared password, for testers.
  Next migration = 0017.
- **Handover notes moved out of the repo (2026-12-23, Claude Opus 5.5):** `HANDOFF.md`,
  `Therapion-Handoff.md`, `Therapion-Handoff.docx` and `SECURITY-REVIEW.md` are kept privately by the
  project lead. Current docs point to `AGENTS.md` and `PROGRESS.md` instead.
- **Ownership updated (2026-12-20, Claude Opus 5.5):** Anas takes over as project lead, as agreed with
  his co-founder. Current-facing docs (README, AGENTS.md, DPIA sign-off line) now name him. No app code
  or database changes.
- **Continued from the handoff ZIP (2026-12-20, Claude Opus 5.5):** Anas Nweiran (`Umbra-XIII`)
  continues from the 2026-12-19 ZIP copy on his own PC. Verified there: lint 0, build green, dev
  server on :5180, landing + both sign-in pages render with 0 console errors, Supabase auth healthy,
  anon denied on `patients`/`staff`, public sign-ups disabled. All 13 RX modules loading when signed
  in, with 0 console errors, was reported by the project's separate signed-in check, not reproduced
  in this session. Academy behind its login: not checked. Git history before the import commit lives
  in the co-founder's `realvlt2000-code/Therapion`; this repo starts fresh from the snapshot.

## Previous RESUME block (2026-12-19)  —  ▶▶ PROJECT HANDED OVER: the co-founder handed Therapion to Anas, who leads the work — ownership-transfer steps are `HANDOFF.md` §3. **On 2026-12-19 the co-founder handed the project files to Anas (ZIP copy), and Anas took over the work. The transfer steps in `HANDOFF.md` §3 (moving the original GitHub repo and the Supabase project, the app Owner role, the legal/business paperwork) were left for later.** **Start with `HANDOFF.md`** (status, access checklist, architecture, features, decisions, plans, connectors, open items). Live state verified today: backend healthy, anon locked out, public sign-ups DISABLED, lint 0, build green, **0016 still NOT applied** (co-founder/owner action), password rotation unconfirmed, DPIA review due 2026-12-19. Next migration = 0017. Next feature = whatever the new owner authorizes (candidates in HANDOFF §10) ◀◀
- **Project files handed to Anas; account steps later (2026-12-19, Claude Opus 5.5):** the
  co-founder handed the project files to Anas, and Anas took over the work; the transfer steps in
  HANDOFF.md §3 were left for later. Anas receives a ZIP
  snapshot of the repo (`git archive` of HEAD, so no node_modules/dist/backups/local settings)
  plus `app/.env` (only the public URL + publishable key, same as inside Therapion-app.html).
  HANDOFF.md §1/§3/§4/§5 describe this and how to run from the ZIP.
- **Fix: blank page when storage is blocked (2026-12-19, Claude Opus 5.5):** co-founder reported
  `Therapion-app.html` "not opening". Reproduced: opened where browser storage is blocked (the
  Claude app's file preview loads it as a `data:` URL; sandboxed mail/chat previews behave the
  same) the app crashed on its first `localStorage` read (theme) → blank page. Opened normally it
  was fine. Fix: new `lib/storage.js` (try/catch get/set/remove) used by `App.jsx`; the sign-in
  log's write guarded too; Settings' device-draft save left throwing on purpose (its "Could not…"
  toast is the honest outcome). Verified in the built-in browser: blocked-storage `data:` load →
  landing + RX sign-in render, 0 console errors; normal load → works, theme still remembered.
  Lint 0, build green, `Therapion-app.html` regenerated with `tools/export-single-file.mjs`.
- **Full-takeover ownership steps (2026-12-19, Claude Opus 5.5):** co-founder confirmed the co-worker
  takes over FULLY — the new owner is **Anas Nweiran, GitHub `Umbra-XIII`** (account verified via
  the public GitHub API: user "Anas Nweiran", no public repo named Therapion). He is already the
  app's linked Pharmacist, and `staff.user_id` is UNIQUE, so step 1 PROMOTES his existing row to
  owner (a second row for his login would fail). Rewrote `HANDOFF.md` §3 as a 5-step transfer in a
  lock-out-safe order: (1) Anas's staff row promoted to owner (verify `linked`), (2) Supabase project
  transferred into the co-worker's own org (co-founder joins it as Developer first; URL/ref/keys/data
  unchanged, no downtime free→free, no undo; fallback = co-worker made Owner of the co-founder's org,
  co-founder leaves), (3) GitHub repo transferred (co-worker accepts within one day; redirects;
  co-founder auto-added as collaborator), (4) off-repo handover incl. legal/IP as a separate track,
  (5) lock-down: co-founder's staff row DEACTIVATED, not deleted (audit_log / stock_movements are
  append-only and reference staff), optional login delete, DB password + test-account resets.
  Transfer procedures checked against the official GitHub + Supabase docs that day. AGENTS.md
  now says "founder" = the current project owner after the transfer. The Claude Docs copy was
  updated to match (rev 14). `Therapion-Handoff.docx` is now built locally from `HANDOFF.md` with
  the `docx` npm library (A4, 19 headings, 12 tables, page numbers; ZIP + XML checks pass) —
  hand-copying the Docs export's base64 failed its CRC check twice (a repeatable copy error), so
  don't use that route for large exports; use the doc's own ⋯ → Export menu instead.
- **Project handoff + completeness audit (2026-12-19, Claude Opus 5.5):** wrote `HANDOFF.md`
  (19 sections: summary, live status, access checklist, first week, run, repo map, architecture
  + security model, feature inventory, open items, roadmap, decision log, working rules, lessons,
  Therapion-P separation, native handoff files, connectors/services/tools used, work history,
  what doesn't transfer, glossary) + a private Claude Docs copy and `Therapion-Handoff.docx`
  (Word export, ZIP CRCs verified; contains no passwords). Live checks: Supabase auth healthy;
  anon `permission denied` on tables; `/auth/v1/settings` → `disable_signup: true` (co-founder
  action #1 is DONE — docs said pending); `pharmacies.branch_name` absent → **0016 not applied**.
  Closed a real gap: the single-file export script was never committed → added
  `tools/export-single-file.mjs` (indexOf/slice + split/join, no `String.replace`), verified
  **byte-identical** to the committed `Therapion-app.html`. Refreshed stale docs: README (was
  still describing the old prototype + demo passwords), AGENTS.md (handoff pointer, sign-ups
  done, 0016 verified unapplied, export command), SECURITY-REVIEW (#2 done, #3 unconfirmed),
  CODE-REVIEW (0013 long applied), status banners on supabase/README, compliance notes and the
  roadmap. Secret scan of tracked files: clean (only the by-design publishable key in the
  export). No app code changed → lint 0 / build green unchanged; export not regenerated.

## >>> RESUME / NEXT STEP (updated 2026-08-26)  —  ▶▶ ACT-2 SETTINGS + GUIDED PHARMACY SETUP SHIPPED by OpenAI Codex; co-founder is reviewing it before authorizing the next RX/Academy feature. Migration **0016_pharmacy_settings.sql** is ready but still needs the co-founder to apply it in the Therapion RX/Academy Supabase project; until then the screen honestly saves a device draft and upgrades to pharmacy-wide database sync afterward. NEXT migration number = 0017. The planning + supply-chain ERP belongs exclusively to the separate `Therapion-P` repository; do not add it here. AGENTS.md is synchronized with this state for Claude/Codex continuity ◀◀
- **Repository separation corrected (2026-08-26, OpenAI Codex):** removed the supply-chain ERP
  specification, implementation handoff, 26 mockups and local document-rendering scratch files that
  had been mistakenly placed here. The complete material was transferred first to the correct
  `Therapion-P` planning repository/branch and pushed there in commit `393b7f4`. This corrective
  commit changes no Therapion RX/Academy app code, database, live data, build artifact or deployment.
  The co-founder accidentally attempted this repo's 0016 migration in Therapion-P; read-only
  verification returned `public.pharmacies = null`, so it had no target and changed no planner data.
- **Claude/Codex handoff sync (2026-07-25, OpenAI Codex):** updated the shared `AGENTS.md`
  playbook with the shipped Settings architecture, commit `40f76e6`, the 0016-pending state,
  next migration number 0017, verified evidence, and the explicit instruction not to rebuild
  Settings or begin the next feature before the co-founder approves it. Documentation-only change;
  no app rebuild or `Therapion-app.html` regeneration required.
- **Settings + guided pharmacy setup (2026-07-24, OpenAI Codex):** replaced the Settings
  placeholder with a six-station owner-managed setup: pharmacy identity; Jordan-first regional
  defaults; checkout tax/payment methods; cashier shifts, delivery and warehouse defaults;
  receipt/medicine-label controls with a live receipt preview; and deterministic FEFO, expiry
  and low-stock safety rules. Read-only staff can inspect the configuration. Completion is
  explicit (saved stations, not guessed), with required-field and expiry-window validation.
  Added migration **0016** by extending the existing tenant-root `pharmacies` row (existing
  owner-write RLS/grants remain the security boundary), plus an honest local device-draft
  fallback that preserves work until 0016 is applied, with an owner-only discard/restart control.
  Verified in the authenticated owner
  preview: all six stations, both validation failures, 100% completion, reload persistence,
  compact 720px layout, and zero fresh console errors. `npm run lint --prefix app` = 0;
  production build green; `Therapion-app.html` regenerated as an 868 KB single-file export.
- **Agent playbook (2026-07-12):** wrote the Fable 5 → Opus 4.8 handoff playbook and saved it
  twice: machine-local assistant memory + **AGENTS.md** (repo root, replaces the empty Cowork
  stub) so it travels with the code. Covers: prime directives, code idiom to preserve, the
  RLS-is-the-only-wall security pattern (grants/anon-revoke/definer search_path lessons from
  0011/0014/0015), migration workflow (next = 0016, co-founder applies, app degrades gracefully),
  verification discipline + preview gotchas, single-file export trap, PS 5.1 traps, the
  phase-numbering decoder (doc Phase 5→harden, 6→deploy, 4=AI comes LAST), and detailed
  guidance for the remaining steps (real data → harden [backups/DPA/DPO/pen test] → deploy
  [staging/monitoring/auth URLs] → Phase 4 AI [Edge-Function proxy, server-side key+scrub]).
  Also this session: URL health check (repo private ✓ reachable; Supabase healthy; anon
  properly locked out) + Aumet (aumet.com "Pulse") logged as the Jordan competitor reference
  for the Marketplace/Sourcing waves. No app code changed — Therapion-app.html NOT regenerated.
- **Wave-1 follow-up (2026-07-03):** merged the two live dashboard cards (Stock & dispatch alerts +
  QA expiry watch/activity) into ONE station — **Station 04 · AI QA Audit** (gHot strip): left col
  stock & dispatch alerts, right col expiry watch (shelf/WH) + latest audit activity; the "Open
  warehouse" / "View audit" buttons moved to the station header; Mall Market → Station 05,
  Trending Brands → Station 06. Verified live (0 fresh console errors; stale mid-edit HMR noise only).
- **Wave-1 follow-up 2 (2026-07-03):** AI QA Audit made professional/legible — the three surfaces
  are now clearly-bounded **Panels** on a responsive grid (auto-fit ≥300px): each with a colored
  signature strip + icon badge + bold title + live count — STOCK & DISPATCH ALERTS (amber),
  EXPIRY WATCH (red, clock icon, shelf/WH sub-columns w/ bolder labels), LATEST AUDIT ACTIVITY
  (cyan, fingerprint). New shared `Panel` component in Dashboard.jsx. Verified live + screenshot.
- **Wave 1 (2026-07-03):** (1) Dashboard first in the top nav; Settings added last; new nav items
  **Sourcing** (Suppliers & PO moved OUT of Inventory, inventory-gated), **Marketplace** (Ph Mall
  teaser screen), **Ph Business** + **Settings** (placeholders w/ custom notes) — client-side
  routes for now, get real app_module enum values when the features land (see data/perms.js note).
  (2) Dashboard rebuilt as **stations**: Welcome + signed-in name (gradient) above LIVE OVERVIEW;
  Station 01 Sales overview (revenue/dispenses+units/gross profit + NEW live **Total customers**
  via countPatients()); Station 02 Quick actions (New sale → POS + 5 Ph-Mall stubs); Station 03
  WH Overview (Quick smart dispatch → Inventory, Sell Ph Mall stub, **Top dispatched** live from
  v_top_sellers) + the live alert/QA cards kept beneath; Station 04 Mall Market Overview (Special/
  Exclusive/Flash stubs); Station 05 **Trending Brands** (live, ranked by units dispensed).
  Verified in the authenticated preview: nav order, welcome name, all 5 stations, stub toasts,
  Sourcing page (5 suppliers + Generate PO), Inventory down to 4 tabs + retitled. eslint 0.

## >>> RESUME / NEXT STEP (updated 2026-07-02, seventh pass)  —  ▶▶ FEATURE #1 SHIPPED: sidebar → **top navigation bar** (d21151d). Glowing emblem top-left (no wordmark), 9 module pills (active = brand gradient), hamburger removed; verified live RX + light + mobile, 0 console errors. Co-founder liked the sidebar-nav idea; more app features/edits to come. Still-open CO-FOUNDER ACTIONS (Supabase dashboard): disable public signups + rotate weak passwords (0015 already applied+verified; point-4 leaked-password is Pro-only, skipped). NEXT = co-founder's next feature ◀◀
- **Feature #1 — top nav (2026-07-02):** replaced the left Sidebar + hamburger with a sticky top-nav
  used by both RxApp + AcademyApp (shared AppShell/Header). Row 1 = glowing `emblem-glow` logo
  (THERAPION wordmark removed) + AI chip + theme toggle + user/sign-out; row 2 = module pills
  (icon + `short` label from nav.js/academy-nav.js; full label = tooltip; each screen already renders
  its own CardHeader title so nothing lost). Deleted Sidebar.jsx + dead RX_TITLES/ACADEMY_TITLES +
  eyebrow/title/groupLabel props. index.css: `.navpill` hover/focus + narrow-screen collapse
  (`.hdr-user` hides). Build green, eslint 0, Therapion-app.html regenerated.
- **0015 verified live (2026-07-02):** ran both forgery attempts via the authenticated owner
  session against PostgREST. exam_attempts direct INSERT → `42501 permission denied` (only
  submit_exam RPC can score now). audit_log insert with a forged actor_name → the BEFORE-INSERT
  trigger stamped the true actor (auth_staff_id → "Muataz Obaidi"); left one labelled immutable
  verification row (seq 33) in audit_log — expected, append-only. Point 4 (leaked-password /
  HaveIBeenPwned) is Pro-only; co-founder is on free tier and declined — not a hole, just a nice-to-have.
- **Security review (2026-07-02):** audited all 0001–0014 migrations (RLS/grants/definer funcs),
  the frontend (no XSS sinks, document.write escaped), and git (real .env never committed;
  only public anon key in the bundle, by design). Verdict sound. **Migration 0015** closes:
  (1) `exam_attempts` let a student POST a forged score → revoked client write, only the
  submit_exam RPC scores now; (2) `audit_log` let staff forge actor_name → BEFORE-INSERT trigger
  stamps the actor from the session (runs before the hash-chain trigger); (3) belt-and-braces
  REVOKE tables from anon. No app/code change — 0015 only tightens; nothing to rebuild.
  Remaining co-founder actions are Supabase dashboard settings (signups off, password policy, MFA)
  — all in SECURITY-REVIEW.md.
- **Staleness fix + live verification (2026-07-02):** co-founder reported "shelf stuck at 211" after
  dispensing 11 Panadol — the DB was CORRECT (dispenses committed + decremented), but the
  Inventory screen reads lib/inventory.js's module-level store, which never refetched after a POS
  sale. Fix: POS calls refreshInventory() after a successful dispense, and Inventory + Dashboard
  refetch the store on mount (stale-while-revalidate). Also: listSales now returns `units`
  (sum of qty) and the Dashboard KPI shows "Dispenses + units" (line-count looked wrong for
  multi-unit baskets). Verified live IN THE AUTHENTICATED PREVIEW (owner session): Panadol
  185 shelf / 599 WH in Inventory; Dashboard "4 + 27 units / JD 42.80 today"; Sales MTD KPIs +
  5 transactions; audit feed shows the 4 dispenses; full reconciliation 211−26=185 ✓.
- **Hotfix 0014 (2026-07-02):** co-founder applied 0013 and hit the digest() error live on dispense
  (the new failure UX worked: basket kept, server reason shown). Root cause: `complete_sale` pins
  `search_path = public` (SECURITY DEFINER hygiene) and the audit_log hash-chain trigger inherits
  that pinned path, so its unqualified `digest()` (pgcrypto, pre-installed in Supabase's
  `extensions` schema — 0001's `create extension if not exists` was a no-op) stopped resolving.
  0014 = two ALTER FUNCTIONs adding `extensions` to the pinned path of `audit_hash_chain()` (root
  fix, future-proofs any definer caller) and `complete_sale`. No app-side change needed.
- **Review backlog cleared (2026-07-02, same session):** all CODE-REVIEW.md items done —
  (P1) **migration 0013 `complete_sale`**: atomic POS dispense (server prices, stock check, shelf
  decrement, 'dispense' stock movement, sealed audit) + POS rewired to await it (busy state, basket
  kept on failure, catalog refetch; legacy fallback until 0013 is applied); **Dashboard fully live**
  (sales KPIs, inventory alerts, audit activity, working Refresh; data/dashboard.js deleted).
  (P2) Encyclopedia case titles anonymised (no patient names); DosingSchedule print HTML-escaped.
  (P3) Sales **Export CSV** implemented; CRM KPI tiles computed live; header search+bell removed;
  Landing **story modal** (verified in browser); pregnancy chip live via countPregnantPatients();
  sidebar shows user name. (P4) new **lib/useLoad.js** adopted by 9 screens (eslint 21→**0**);
  dead seed exports + perms localStorage fallback deleted; who:/session dead args dropped.
  `npm run build` green; landing + story modal verified 0 console errors (authed screens need the
  co-founder's login — exercise POS dispense after applying 0013: expect shelf_qty to drop + a
  'dispense' stock movement + audit row, and an "Insufficient shelf stock" toast when overselling).
  Therapion-app.html regenerated from this build. Still open (co-founder): rotate weak passwords.
- **Full-app code review (2026-07-02, Fable 5):** read all 50 files under app/src + backing migrations.
  Fixed now: (1) frozen `TODAY_YM='2026-06'` in lib/safety.js + lib/inventory.js → real date (expiry
  blocks/statuses were stuck in June); (2) removed the POS Ciprobay basket auto-seed (prototype residue);
  (3) Receiving-tab guards (no-op `someChecked!==null`, qty-0 RPC, unselected drug picker on slow load);
  (4) lint cleanup 21→10 (rest is one systematic fetch-on-mount pattern). All ranked findings + the
  fix plan live in **CODE-REVIEW.md** — top item: **POS dispense never decrements shelf stock** (needs a
  `complete_sale` RPC, migration 0013). Build green; landing verified 0 console errors (authed screens
  need the co-founder's login).
- **Single-file export:** `Therapion-app.html` (repo root, ~809 KB) = the live React app inlined into one
  double-clickable HTML file (CSS+JS+emblem inlined, zero external refs; still talks to live Supabase).
  Regenerate after each change batch: `npm run build --prefix app`, then inline dist/ (inject the JS by
  index-slicing, NOT String.replace — minified `$'`/`$\`` sequences corrupt the output). Verified via
  http and file://.

## Previous resume point (2026-06-27) — PHASE 3 COMPLETE + FULLY VERIFIED LIVE (incl. all 3 polish items). Migrations 0001–0012 all applied. App runs end-to-end on Supabase.
- **Migration 0012 applied + exam round-trip VERIFIED LIVE (2026-06-27).** Co-founder ran 0012 (submit_exam) and
  the read-only grants check confirmed submit_exam + v_sales_daily + v_top_sellers all authenticated_ok=true.
  Verified as student: load assigned paper (exam_questions_public, answer-free) → answer → submit →
  `POST /rpc/submit_exam → 200` returning {score:0,total:5,correct:[…]} (0/5 because I picked option 0 on all;
  the server graded against the hidden key). Zero-leak confirmed: answer_idx never fetched to the client.
  Earlier same session: exam authoring verified as academic (exam_papers + exam_questions 201). NB: the
  transient "Failed to reload Sales.jsx" HMR errors in the console were stale edit-window artifacts — `npm run
  build` is green and the dev server serves Sales.jsx 200.
- **Only migration to ever re-check: none.** 0001–0012 are all applied (probed live). 0011's blanket grant +
  default-privileges already cover the views and the new function.
- **Polish round (2026-06-27):** (1) **Sales charts live** — 14-day revenue + Top sellers compute from
  v_sales_daily / v_top_sellers (db.js listSalesDaily/listTopSellers); procurement stays a labelled sample
  (no PO table). (2) **Nav-gating from the DB** — RxApp reads role_permissions (getRolePermissions) and
  filters the sidebar from it (DEFAULT_PERMS until loaded); the localStorage perms mirror is gone. (3)
  **Academy exam round-trip** — academic authors a paper+questions (db.js createExamPaper → exam_papers/
  exam_questions, answer key server-side); student loads the answer-free exam_questions_public view and
  submits via the **submit_exam RPC** (new **migration `0012_exam_submit.sql`** — SECURITY DEFINER, grades
  server-side, records exam_attempts, returns {score,total,correct[]} without the key). ExamEngine.jsx rewired
  accordingly. `npm run build` passes.
  **>>> CO-FOUNDER ACTION: apply `supabase/migrations/0012_exam_submit.sql` in the Supabase SQL editor <<<**
  (assigning a paper + loading questions already works without it; only the student *submit* needs it). After
  that, exam submit is fully live. Everything else this round is verifiable now.
- **Live verification COMPLETE (2026-06-27).** RX as owner (motazzaki2000@gmail.com): login→role; POS dispense →
  sales+sale_items+audit_log all 201, audit log shows the entry with real SHA-256 hash, Sales shows the live
  TX+KPIs; inventory dispatch RPC moved Panadol WH 600→599/shelf 210→211; Roles + Payroll read live (2 real
  staff). **Academy now reachable + verified:** co-founder created auth users academic@therapion.app /
  student@therapion.app (+ academy_members rows). Gotcha hit & fixed: the first academy_members insert landed
  with user_id=NULL (the email sub-select didn't match at insert time) → login authenticated then signed out
  ("no Academy record"); fixed by deleting the null rows and re-linking (a correctly-linked dup already
  existed → unique-violation on the naive UPDATE; resolved via delete-nulls + conditional insert). Academic:
  all 4 nav incl Encyclopedia, generate+save case → teaching_cases 201, My Cases reads it back (6). Student: 3
  nav (no Encyclopedia), role=Student. 0 console errors throughout. NB: verification left real immutable rows
  in the DB (a sale TX-56886, audit entries, a teaching_case, a Panadol stock movement) — expected.
- **Academy teaching-cases wired live (2026-06-26):** lib/cases.js getCases/addCase now hit the
  `teaching_cases` table (db.js listCases/createCase; createCase sets author_id = auth.uid() so students
  pass RLS). CaseGenerator (save), MyCases (list/KPIs), Encyclopedia (add manual / from-patient) are async;
  SEED_CASES kept as an illustrative library; manual summaries persist in `body`. **Exam Engine left on its
  static MCQ bank** (the zero-leak exam_papers/questions/attempts round-trip is more complex + unverifiable).
  **IMPORTANT — Academy is unverified + currently UNREACHABLE:** the co-founder's auth users are linked to
  `staff` only, so the Academy login (getMyAcademyMember) returns null → "no Academy record linked". To use/
  verify Academy, create an `academy_members` row linked to an auth user (academic or student). `npm run
  build` passes.
- **Phase 3 verification still pending (co-founder):** I lost the preview's authenticated session on a server
  restart and don't have the co-founder's password, so the new modules are build-verified only. Co-founder should
  log in (owner) and exercise: POS dispense (→ sale + audit hash row), Inventory dispatch/receive (→ stock
  moves + audit), Roles save, Payroll run, Patients add/erase. Drugs + Patients + Auth were verified live
  earlier this session.
- **Sales wired live (2026-06-26):** POS "complete dispense" now persists a sale + sale_items (db.js
  createSale); Sales.jsx computes the KPIs (MTD revenue/transactions/avg basket/gross margin/discounts) and
  the Recent-transactions table from live `listSales()`. The 14-day chart / top sellers / procurement remain
  clearly-labelled "sample" until history accrues (top sellers will use v_top_sellers). Sales start empty and
  fill as POS is used.
- **Payroll wired live (2026-06-26):** Payroll.jsx register reads live `staff` (listStaff); Pay → payStaff
  (staff.pay_status); Run payroll → runPayroll inserts payroll_runs + payroll_lines and flips the register.
  NOTE: `staff` is owner-write by RLS, so marking staff Paid needs owner (runs/lines are payroll-module
  gated); fine for the owner. Register shows the real staff the co-founder created (2), not 6 demo rows.
  `npm run build` passes. Live-auth checks are the co-founder's.
- **Inventory movements wired live (2026-06-26):** lib/inventory.js dispatch/receive/dispose now call the
  `dispatch_stock`/`receive_stock`/`dispose_stock` RPCs (atomic: update drugs qty + append stock_movements +
  write audit), then refetch the catalog. Local overrides + local recordAudit removed; mapDrug now maps
  `quarantined_qty`. Inventory.jsx handlers are async. db.js gained dispatchStockRpc/receiveStockRpc/
  disposeStockRpc.
- **Roles/Perms wired live (2026-06-26):** Roles.jsx reads the matrix from `role_permissions`
  (getRolePermissions) and Save writes back via saveRolePermissions (RLS: owner-only UPDATE; rows seeded).
  The save also mirrors to localStorage so the existing sidebar nav-gating (effectivePerms/allowedNav, still
  localStorage-based) reflects it immediately — nav gating itself was NOT refactored (low-risk choice; owner
  sees all regardless). Loading/error/saving states added.
- **CRM campaigns wired live (2026-06-26):** PatientsCRM reads the `campaigns` table (listCampaigns); CRM_KPIS
  stay seed (aggregate figures, no table). `npm run build` passes for all three. Live-auth verification is
  the co-founder's (preview lost the session on restart; owner login needed).
- **Audit module wired live (2026-06-26):** `lib/audit.js` recordAudit now writes to the live append-only,
  SHA-256 hash-chained `audit_log` (via `lib/db.js`). Rich POS call shapes (patient/items/total/tx/reason/
  alerts) fold into a readable `detail`; `who` is dropped — the DB snapshots actor_name from the signed-in
  staff. `db.js` recordAudit collapsed to a single staff select. The Audit screen's **Immutable audit log**
  now reads `listAudit()` from the DB (risk→severity, created_at timestamp, real `#row_hash` badge per row,
  Refresh button, loading/empty/RetryNotice states); seed `AUDIT_TIMELINE` dropped. The tabbed "Audit
  records" (AUDIT_TABS) stays seed but is now labelled "sample records" pending per-module wiring (will read
  from sales/stock/audit tables later). `getAudit()` removed (only the screen used it). `npm run build`
  passes; fresh load is error-free. NOT self-verified authenticated: the live log sits behind login and I
  don't have the co-founder's password — co-founder confirms by logging in, doing a dispense/GDPR action, opening
  Audit → entry appears with its #hash, persists across reload, and is immutable (UPDATE/DELETE blocked by
  RLS + trigger).
- **Patients module wired live (2026-06-26):** PatientsCRM + POS now read `listPatients()` from `lib/db.js`
  (no more `data/patients.js` PATIENTS seed); new-patient intake calls `createPatient()` (real persistence,
  returns the mapped row); Erase calls `erasePatient()` = real GDPR Art.17 DB delete (patient_meds cascade).
  Loading/empty/RetryNotice states added; null-age handled (sends null, displays cleanly). **Verified live
  in the owner session:** `GET /rest/v1/patients` → 200 returning `[]` (the table is empty — only `seed.sql`
  was loaded, not `seed_demo.sql`), screen shows "No patient profiles yet — add one from Point of Sale", 0
  console errors. NOT yet exercised: a real create/erase round-trip (would write to the live DB — left for
  the co-founder, or a deliberate test). CRM KPIs + campaigns (data/crm.js) are still seed — separate task
  (campaigns table exists in the DB; needs a db.js fn). `npm run build` passes.
- **Phase 3 progress (2026-06-26):** `app/.env` filled in (URL + publishable/anon key, gitignored).
  **Auth is live** — demo passphrases (RX 1–7 / Academy 1–2) replaced by real Supabase email+password.
  Role is now authoritative from the DB (`staff.role` / `academy_members.role`), resolved right after
  `signInWithPassword`; the role-tile selector is gone (LoginScreen = email+password only). **Drugs
  module is live** — every `DRUGS` consumer (DrugIntelligence, Encyclopedia, POS, lib/inventory.js)
  now reads `listDrugs()` from `lib/db.js`; `data/drugs.js` keeps only the static helpers
  (SEV_COLOR/typeGrad/pregColor/typeColor). **Robustness pass (ultracode):** session restore on
  refresh (App.jsx re-resolves role from a persisted Supabase session; `thp_app` remembers the side;
  `onAuthChange` clears state on external sign-out); shared `RetryNotice` (components/ui.jsx) shows
  error+Retry instead of a permanent fake "Loading…" on a failed `listDrugs()`; `resetInventory()`
  wipes the module-level stock store on sign-out so nothing leaks across accounts. `npm run build`
  passes; verified live in the dev server (bad login → real 400 "Invalid login credentials"; hard
  reload → restored straight into the authenticated RX dashboard with live data). NOT done: co-founder
  still to confirm a *successful* real owner/pharmacist login end-to-end (I don't have the passwords).
  Preview note: another chat holds :5173, so launch.json pins `therapion-vite` to :5180 (--strictPort).

- Phase 0 (Git + GitHub) DONE. Repo: https://github.com/realvlt2000-code/Therapion (origin/main).
- **Phase 1 (real React app at `app/`, Vite 8 + React 19 + lucide-react) — COMPLETE & verified.**
  Every RX (8) + Academy (4) module is real React. `npm run build` passes; 0 console errors.
  - Run it: `npm run dev --prefix app` → http://localhost:5173  (after `git clone`:
    `npm install --prefix app` first — node_modules/ + dist/ are gitignored).
  - Logins: RX Owner `1`…Auditor `7`; Academy Academic `1` / Student `2`.
  - Prototype reference (if needed): `python -m http.server 8765` → /Therapion.html
    (screenshots time out on it — inspect via DOM/eval; also note screenshots were flaky for the
    whole React app late in the build session — verify via DOM/eval + `npm run build`).

- **>>> PHASE 2 DECISIONS LOCKED (2026-06-21): first market = Jordan/MENA, hosted EU/Frankfurt
  (`eu-central-1`); delivery = migrations + guide in the repo (co-founder applies on their account). <<<**
- **>>> PHASE 2 APPLIED + VERIFIED on the live Supabase project (2026-06-26). <<<** Co-founder created the
  Frankfurt project, ran migrations 0001–0011 + `seed.sql`, created owner (Muataz Obaidi /
  motazzaki2000) + pharmacist (Anas Nweiran / anas.ich96) auth users and linked them to `staff`, and
  the **RLS smoke test PASSED**: impersonating each user in the SQL editor, owner saw payroll_runs rows
  + drugs(14); pharmacist saw payroll_runs **0** (blocked) + drugs(14). Role matrix enforced server-side.
  - **Two fixes landed during apply** (committed): `seed.sql` cast `role_permissions.modules` to
    `app_module[]` (was text[]); **new migration `0011_grants.sql`** grants table/seq/func access to the
    `authenticated` role (Supabase didn't auto-grant raw-SQL tables → "permission denied for table"
    before RLS even ran). RLS + append-only triggers still protect everything.
  - **How to RLS-test in the Supabase SQL editor** (for future): editor runs as admin (bypasses RLS);
    impersonate with `set local role authenticated; select set_config('request.jwt.claims',
    '{"sub":"<user-uuid>"}', true);` then your query — all in ONE Run (one transaction).
  - **Phase 3 step 7 ALREADY DONE (2026-06-21, commit a8a59ea):** Supabase client + data-access
    scaffold added and INERT (nothing imports it; `npm run build` passes; 0 `supabase` refs in the
    bundle — tree-shaken). Files: `app/src/lib/supabase.js` (client from `VITE_SUPABASE_URL`/`ANON_KEY`),
    `app/src/lib/db.js` (maps tables → the existing `data/*.js` shapes: auth/session/perms + drugs +
    patients CRUD + audit — template for the rest), `app/.env.example`, `.env*` gitignored,
    `@supabase/supabase-js` dep. Wakes up only when `app/.env` is filled in (Phase 3 step 8).
  - **Then Phase 3 (steps 8–11)** = co-founder adds `app/.env` (URL + anon key) → I swap the remaining
    `data/*.js` imports for `db.js` queries, module by module, verifying each against the live DB.
    Phase 4 = AI proxy (move Academy/encyclopedia AI server-side with the key + identifier scrub — DPIA).
  - The blueprint mapping (kept for reference): `data/drugs.js`→`drugs`(+`drug_interactions`,`suppliers`);
    `data/patients.js`→`patients`(+`patient_meds`); `data/payroll.js`→`staff`(+`payroll_runs/_lines`);
    `data/sales.js`→`sales/sale_items`; `data/crm.js`→`campaigns`; `data/audit.js`+`lib/audit.js`→`audit_log`;
    `lib/signins.js`→`sign_ins`; `lib/inventory.js`→`stock_movements`+RPCs; `data/academy.js`+`lib/cases.js`
    →`teaching_cases/exam_*`. RLS policies = `data/perms.js` (`DEFAULT_PERMS`) via `has_module()`/`is_owner()`.

- POS extras DONE (2026-06-21): dosing-schedule grid + "+ New patient" intake form (see Phase-1 log).
- REMAINING optional polish (non-blocking, do anytime): KPI drill-down modals + notification-bell
  dropdown panel (visuals are in place, interactions to come).
- See Therapion-Architecture-Roadmap.md (Phases 1–6).

## Phase 1 — screen migration (2026-06-20)
Approach: the minified `Therapion.html` is the REFERENCE. Pulled exact design tokens, copy,
per-element inline styles and lucide icon names out of the *rendered* prototype DOM via the
preview server's eval (screenshots hang on the prototype, evals are fine), then rebuilt as clean,
componentised React. No minified code copied — faithful re-implementation.
- **Design foundation** (`app/src/theme.js` + `app/src/index.css`): ported the `g` token object
  (CSS-var neutrals + accent palette + 5 gradients) and the full global stylesheet — Orbitron +
  Chakra Petch fonts, `:root`/`.theme-light` variables, every keyframe + utility class
  (`glass`, `hover-rise`, `grid-bg`, `scanbox`, `chip`, `land-card`, `orbDrift`...).
- **Shared atoms** (`app/src/components/`): `Icon.jsx` (lucide registry, kebab names like the
  prototype), `atoms.jsx` (Emblem, IconTile, Chip, BackButton, GhostButton, PrimaryButton),
  `ThemeToggle.jsx`. Brand emblem extracted from base64 → `app/src/assets/therapion-emblem.png`
  (512px) via `.claude/extract-assets.mjs`; also used as favicon.
- **Landing** (`screens/Landing.jsx`): emblem + glowing THERAPION wordmark, RX (featured, magenta)
  + AI Academy (violet) entry cards, 4 feature chips, "Get to know us" ghost link, drifting orbs
  + scanline + grid bg. Pixel-faithful to prototype (verified by screenshot).
- **Logins** (`screens/LoginScreen.jsx` shared shell + `RxLogin.jsx` / `AcademyLogin.jsx`):
  RX = 7 roles (Owner..Auditor) with per-role icon + gradient tile, violet selection, 2FA/audit
  chips, **LAST SIGN-INS** panel (localStorage `thp_signins`); Academy = Academic/Student, cyan
  selection. Passphrase field w/ show-hide eye. Demo pw: RX 1–7, Academy Academic 1 / Student 2.
  Wrong pw → inline error + blocked (verified). Correct pw → records sign-in → app.
  NOTE: Delivery role uses a `truck` icon (prototype rendered `arrow-right` — treated as a bug).
- **State + plumbing**: `App.jsx` = view machine (landing → rx/academy-login → app) + theme state
  persisted to `thp_theme`; `lib/signins.js` = sign-in log; `SignedInPlaceholder.jsx` is a
  TEMPORARY post-login screen until the shell lands. `main.jsx` unchanged.
- Verified end-to-end in the Vite dev server: landing, RX login (dark + light), wrong/right pw,
  sign-in panel, Academy login, theme toggle + persistence. Zero console errors. `npm run build` OK.

### App shell + RX Dashboard (2026-06-20, part 2)
Pulled the prototype's shell + dashboard out of the rendered DOM the same way (eval, not
screenshots), then rebuilt clean.
- **UI primitives** (`components/ui.jsx`): `Card` (glass; `kpi` = violet ring/glow, `panel` =
  soft shadow), `CardHeader` (icon-tile + magenta eyebrow + title + right slot), `CountBadge`,
  `StatusBadge` (outlined EXPIRED/<1 MONTH/<3 MONTHS), `KpiTile`, `Sparkline` (static SVG — no
  chart lib). Icon registry + theme extended (added `orange #ff8c42` + ~14 lucide icons).
- **Shell** (`components/shell/`): `Sidebar.jsx` (248px: brand top w/ glow wordmark, nav group
  "THERAPION RX" w/ active gradient + left accent bar, user chip w/ ROLE initial + sign-out),
  `Header.jsx` (menu toggle, eyebrow+title, search, pregnancy chip, bell w/ unread dot, labelled
  theme toggle, "AI online"), `AppShell.jsx` (sidebar + sticky header + padded 1360px content,
  collapsible sidebar). Nav data in `data/nav.js` (`RX_NAV` + `RX_TITLES`).
- **Dashboard** (`screens/rx/Dashboard.jsx`, data in `data/dashboard.js`): page header
  (LIVE OVERVIEW / Pharmacy Command Center / Refresh + New sale), 4 KPI tiles (Revenue, Scripts+
  Items, Gross profit [owner-only — hidden for non-owners], AI safety blocks) w/ corner-glow +
  sparkline, then `.dash-2col` band: Stock & dispatch alerts (expired + below-min rows, Open
  warehouse) + QA expiry-watch & AI activity (shelf/warehouse expiry columns + QA AI feed, View
  audit). "New sale"/"Open warehouse"/"View audit" navigate to pos/inventory/audit.
- **Routing**: `screens/RxApp.jsx` holds `route` state, renders Dashboard (real) or
  `ModulePlaceholder` (on-brand stub) per nav key; `App.jsx` sends rx sessions to `<RxApp>`.
- Verified live: dashboard (owner sees Gross profit), both bottom cards, nav switching + header
  title update + placeholder, sidebar avatar "O", dark+light. Zero console errors; build OK.

### Drug Intelligence + shared drug data layer (2026-06-20, part 3)
Scraped the full catalog out of the running prototype (clicked through all 14 detail panels via
eval) rather than reading the minified data line.
- **Shared data** (`data/drugs.js`): all 14 SKUs with brand/generic/strength/form/class, type
  (Rx/OTC), pregnancy category, insured, price/cost/margin, shelf+WH qty, min, expiry, batch,
  shelf-loc, barcode, origin, supplier, dosing, timing+schedule slots, food + pregnancy notes,
  side effects, and known interactions (severity + partner + text). Plus `SUPPLIERS` (5) and
  helpers `pregColor`, `SEV_COLOR`, `typeColor/typeGrad`. **This is the catalog POS/Inventory/
  Patients will reuse.** (Unicode like ·, →, β, ↑ written directly via the Write tool — UTF-8, no
  mojibake; verified live. NB: the .ps1 ANSI trap does NOT apply to Write-tool files.)
- **Screen** (`screens/rx/DrugIntelligence.jsx`): `.drugs-2col` master-detail (340px list | 1fr
  detail). List = search filter (brand/generic/class) + rows (Rx→violet tile/badge, OTC→teal).
  Detail = header (icon, name, class/Rx/preg/insured chips, price), 9-cell stat grid, Dosing/
  Timing(+slot chips)/Food/Pregnancy cards, coral side-effect chips, severity-coloured interaction
  rows ("No major interactions on file." when empty). `CardHeader` gained a `subtitle` prop.
- Wired into `RxApp` (route 'drugs'). Verified live (owner, 1320px): list, Rx/OTC styling, detail
  for Ciprobay + Augmentin (β-lactam renders clean), search filter ("macrolide" → Klacid+Zithromax),
  dark theme, no mojibake, zero console errors; `npm run build` passes.
- Preview gotcha logged: the preview shares ONE browser page across serverIds, and
  `input[placeholder*="Search drug"]` also matches the header search — target `placeholder*="class"`
  for the drug filter. Verify on the right URL (localhost:5173 = the React app).

### Point of Sale + Rx-AI safety engine (2026-06-20, part 4)
The biggest module. Scraped patient roster + POS layout from the running prototype; the
interaction/food data already lived in `data/drugs.js`.
- **Shared data** (`data/patients.js`): 6 patients with age/sex/phone/tier/points/insurance,
  pregnancy, allergies, chronic conditions, **home meds** (generic-keyed so the DDI scan can run
  basket × home-meds), clinical notes. Reused by Patients & CRM next.
- **Safety engine** (`lib/safety.js`): `analyze(patient, basket)` →
  pregnancy contraindications (preg=Avoid/Contraindicated), allergy (class match), expired stock
  (expiry < 2026-06), DDI (basket drugs' interaction lists vs other basket + home meds, deduped,
  Major/Moderate/Minor), FDI (`foodFlag()` classifies the food note). Hard blocks (pregnancy /
  allergy / expired / Major DDI) set `blocked`. `blockReasons()` feeds the override modal.
- **Audit log** (`lib/audit.js`): `recordAudit` → localStorage `thp_audit` (the Audit module
  will read this).
- **Screen** (`screens/rx/POS.jsx`): 1.05fr/1fr grid. Left = patient `<select>` + safety badges,
  basket (live drug search w/ Enter-adds-top-hit, qty steppers, remove, discount chips + manual %,
  subtotal/discount/margin/total). Right = Rx-AI Clinical Window: pregnancy/allergy/expired alert
  cards (red glow), DDI + FDI engine cards (count badges), per-drug counseling cards
  (DOSE/FOOD/TIMING/PREG + side-effect chips). Dispense gated when blocked → gHot "Override
  blocked" + "Proceed despite alerts" → override modal (lists reasons, justification REQUIRED to
  dispense) → records `Override dispense` risk:crit + alerts. Unblocked → "Complete dispense" →
  toast + audit risk:ok + clears basket.
- Verified live via eval (screenshots hang on this page — renderer quirk, evals fine, 0 console
  errors): Layla+Ciprobay→pregnancy block; Ahmad+Ciprobay→**Major DDI via home-med warfarin**
  (Ciprobay↔Marevan, "home med" tag) + Sulfonamides allergy chip; walk-in happy path; 20% discount
  → JD 4.64, margin 1.54; complete-dispense→audit ok + basket clears; empty-justification guard
  blocks override; justified override→audit crit + alerts. `npm run build` passes.
- DEFERRED to a POS follow-up task: dosing-schedule grid + "+ New patient" inline intake form.
- Preview note: `requestAnimationFrame` does NOT fire in a backgrounded preview tab — use
  `setTimeout` for waits in evals, and read post-render state in a SEPARATE eval (same-tick reads
  are stale). localStorage reads are synchronous and reliable.

### Patients & CRM (2026-06-20, part 5)
Built on `data/patients.js` (already created for POS). Scraped the screen layout from the prototype.
- **Data** (`data/crm.js`): CRM KPIs (members/points/repeat/refills), 4 AI-outreach campaigns,
  `TIER_COLOR` (Gold/Silver/Bronze), `loyaltyMembers(list)` (tiered patients ranked by points —
  takes a live list so erase cascades).
- **Screen** (`screens/rx/PatientsCRM.jsx`): two sections.
  (1) Patient Profiles — `.drugs-2col` master-detail. List rows = avatar (pregnant→gHot, else
  gViolet) + name + age/sex/id + trailing baby icon if pregnant. Detail = avatar + name + meta +
  tier/points/insurance, **GDPR DATA RIGHTS bar** (Export data → downloads
  `therapion-patient-<id>.json` + audit; Erase patient → two-step confirm → removes + audit crit),
  clinical badges (pregnant = solid magenta chip, allergy/chronic chips), then HISTORY (home-med
  list or "No chronic medications on file") + Clinical-notes cards.
  (2) CRM & Loyalty — KPI tiles (KpiTile gained a `spark={false}` prop for no-sparkline tiles),
  ROYALTY TIERS member list (ranked, tier-coloured), AI OUTREACH campaign cards w/ Send buttons.
- Erase **cascades**: both the profiles list and the loyalty list derive from the component's
  local `patients` state, so erasing removes the patient from both (verified: Ahmad → 6→5 profiles
  AND gone from loyalty; P-0871 nowhere). In-memory (resets on reload) — real Art. 17 needs a
  backend.
- Wired into `RxApp` (route 'patients'). Verified live via eval (owner): profiles render, Ahmad's
  meds/allergy/chronic/notes, GDPR export (audit `Data export (Art.15/20)`) + erase (audit
  `Patient erasure (Art.17)` risk:crit + cascade), CRM KPIs/tiers/campaigns. 0 console errors;
  `npm run build` passes. (`KpiTile` gained `spark`; `two-col` CSS helper added.)

### Sales & Analytics (2026-06-20, part 6)
- **Data** (`data/sales.js`): 5 KPIs (MTD revenue/transactions/avg basket/gross margin/discounts —
  discounts uses an amber "watch" delta), procurement spend by supplier, 14-day revenue series,
  top sellers, recent transactions.
- **Screen** (`screens/rx/Sales.jsx`): KPI grid + a small inline SVG `Bars` chart (no chart lib,
  last bar highlighted as "Today"), Top sellers (ranked + bar), Procurement spend by supplier
  (bars + discount/net-margin note), Recent transactions table (horizontal-scroll on narrow).
  Wired into `RxApp` (route 'sales'). Verified live via eval; 0 console errors; build passes.
- NOTE: screenshots have been timing out across ALL pages this session (preview infra, not a code
  issue — evals + DOM reads remain reliable); verification is via eval/DOM, not images.

### Audit & QA AI (2026-06-20, part 7)
- **Data** (`data/audit.js`): `AUDIT_TABS` = 6 tabbed record windows (Drugs dispensed, Price edits,
  Stock receive, Invoice records, Safety blocks, Report exports) each as columns+rows seed data;
  `AUDIT_TIMELINE` = seed immutable-log entries; `SEV_COLOR` (Normal/Sensitive/AI blocked/Override).
- **Screen** (`screens/rx/Audit.jsx`): page header + "Audit records" tabbed card (generic table
  renderer w/ light per-cell tinting for Rx/OTC/Voided/Critical) + "Immutable audit log". **The log
  MERGES live `thp_audit` entries on top** (via `getAudit()`) — the POS dispenses + Patients GDPR
  export/erase done this session show up with a cyan LIVE badge + risk→severity mapping. Has a
  `canAudit` prop (defaults true) for when the Roles matrix lands. Wired into `RxApp` (route 'audit').
- Verified live via eval (owner): tabbed records + tab switching (Safety blocks ↔ Drugs dispensed),
  immutable log, and the 2 LIVE GDPR entries surfacing from the audit log. 0 console errors; build OK.

### Roles & Access — enforced module access (2026-06-20, part 8)
- **Permission model** (`data/perms.js`): `PERM_MODULES` (8) × `PERM_ROLES` (7), `DEFAULT_PERMS`
  per role, `getPerms`/`setPerms` (localStorage `thp_perms`), `effectivePerms(role)` (owner=all,
  `roles` is owner-only), `allowedNav(role)` (adds dashboard, always on).
- **Screen** (`screens/rx/Roles.jsx`): an owner-editable matrix (modules as rows, roles as columns)
  of toggle cells — Owner column + the `roles` (mgmt) row are locked. Save → `thp_perms` + toast.
- **Integration**: `RxApp` now filters the sidebar nav by `allowedNav(session.role)`, redirects
  disallowed routes to Dashboard, and passes `canAudit` to Audit. **Verified live**: Owner sees all
  9 nav items; Assistant (pw 3) sees exactly 4 (POS, Drug Intelligence, Patients & CRM, Dashboard) —
  Inventory/Sales/Payroll/Roles/Audit hidden. Matrix = 56 cells. 0 console errors; build passes.
  (The role-based logins now mean something — access is enforced on the nav.)

### Inventory & Warehouse — GDSP + live stock store (2026-06-20, part 9)
USER-REPORTED BUG (prototype): dispatching WH→pharmacy didn't move quantities. FIXED here with a
real stock store + GDSP-grade workflow.
- **Live stock store** (`lib/inventory.js`): module-level store via `useSyncExternalStore` layering
  movement overrides on the `data/drugs.js` opening quantities. `dispatchStock`/`receiveStock`/
  `disposeStock` mutate it and persist across route changes within the session. Helpers:
  `expiryStatus` (EXPIRED/<1mo/<3mo/OK vs 2026-06), `stockStatus` (OUT/LOW/OK vs min), `storageOf`,
  `monthsToExpiry`. Every movement writes to the audit log (so it shows in Audit's LIVE feed).
- **Screen** (`screens/rx/Inventory.jsx`, tabs): **All stock** (FEFO-sorted, storage + expiry +
  status badges); **Dispatch** (WH→shelf — the fix; live qty input, expired = QUARANTINED + dispatch
  blocked, QA-signed); **Receiving** (GDSP 4-point inspection checklist → PASS adds to WH, FAIL
  quarantines); **Expiring & Quarantine** (FEFO, expired → Write off); **Suppliers & PO** (contacts
  from `data/inventory.js` + Generate PO). Audit `liveEntries` now reads an optional `detail` field.
- **Verified live (owner, eval)**: dispatch 2 Panadol → WH 600→598, shelf 210→212 (+ QA audit
  entry); receive Ciprobay +50 (inspection PASS) → WH 180→230; state persists across tab switches;
  Augmentin (exp 2026-05) QUARANTINED with no dispatch control; FEFO orders Marevan first; all 5
  tabs render. 0 console errors; `npm run build` passes.
- GDSP coverage added: FEFO, receiving inspection w/ quarantine, expired-stock quarantine + dispatch
  block, documented write-off, QA-signed traceable movements, storage-condition display, min/reorder.

### Payroll (2026-06-20, part 10) — last RX module
- **Data** (`data/payroll.js`): 6 staff (base/allowance/deductions/attendance/status); `netOf` =
  base + allowance − deductions.
- **Screen** (`screens/rx/Payroll.jsx`): KPI tiles (employees / monthly net JD 5,618 / paid /
  pending — computed from state), payroll register table, **Run payroll** (pays all Pending → audit)
  and per-row **Pay**. Wired into `RxApp` (route 'payroll'). Verified live (owner): register +
  totals; Run payroll → 2 staff paid, JD 1,572 disbursed, audit `Payroll run`, Pending→0. 0 console
  errors; build passes.
- **>>> ALL 8 RX MODULES NOW MIGRATED <<<** (POS, Drugs, Patients&CRM, Inventory, Sales, Payroll,
  Roles, Audit) + Dashboard + shell + landing + logins.

### Academy shell + role-based nav (2026-06-20, part 11)
- `data/academy-nav.js`: `ACADEMY_NAV` (Case Generator, Exam Engine, Encyclopedia [academic-only],
  My Cases) + titles. `screens/AcademyApp.jsx`: reuses `AppShell` (added a `groupLabel` prop →
  Sidebar) with eyebrow/group "AI ACADEMY", no pregnancy chip, nav filtered by role.
- `App.jsx`: academy sessions now render `<AcademyApp>` (removed `SignedInPlaceholder.jsx`).
- Verified live: Academic (pw 1) → Case Generator / Exam Engine / Encyclopedia / My Cases;
  Student (pw 2) → the same minus Encyclopedia. Modules are on-brand placeholders. Build passes.
  (Console showed stale Vite HMR errors for the deleted SignedInPlaceholder — not a code issue;
  nothing imports it, build is clean.)

### Academy modules (2026-06-20, part 12) — FINAL Phase-1 migration
- **Data/store**: `data/academy.js` (domains, difficulties, demo vignettes, MCQ bank, seed cases,
  aggregated mistakes) + `lib/cases.js` (teaching-case store, localStorage `thp_cases`; seed +
  user-added).
- **Screens** (`screens/academy/`):
  - **CaseGenerator** — domain + difficulty pills → Generate a synthesised vignette
    (presentation/vitals/labs/task + unique seed) → Save to My Cases. "How it works" explainer.
  - **ExamEngine** — MCQ/OSCE toggle, academic paper builder (domain/difficulty + Assign), zero-leak
    stats, Synthesise → answerable 5-MCQ paper → Submit → score + correct/wrong highlighting.
  - **Encyclopedia** — Add-teaching-case card (manual form OR import from an RX patient → cases
    store), formulary search w/ Brief/Standard/Detailed depth → **article built live from
    `data/drugs.js`** (overview/mechanism/food/pregnancy/interactions/side-effects).
  - **MyCases** — KPIs (all/answered/favourites), case library (seed + saved), average score,
    aggregated-mistakes analytics.
- Wired into `AcademyApp`. Verified live (Academic): generate+save a case (→ My Cases shows 6),
  synthesise+answer+submit an exam (scored 3/5 w/ highlighting), Warfarin encyclopedia entry from
  the catalog, My Cases analytics. Build passes.
- **>>> PHASE 1 SCREEN MIGRATION COMPLETE — all RX + Academy modules are real React. <<<**

### POS extras — dosing schedule + new-patient intake (2026-06-21) — Phase 1 fully done
- **Dosing schedule** (`screens/rx/DosingSchedule.jsx`, rendered below the POS grid when the basket
  is non-empty): 5 day-slots (Morning 08:00 / Noon 12:00 / Afternoon 16:00 / Evening 20:00 /
  Night 22:00); per-drug freq selector OD/BID/TID/QID via FREQMAP (default derived from the drug's
  `slots` length); gPrimary-filled active cells. **Edit** mode snapshots the AI plan and lets you
  click cells to toggle ("Back to AI plan" resets); **Print** opens a patient-friendly printable
  window (medicine / how often / when / food advice + signature). Auto-separation note.
- **New patient intake** (`NewPatientForm` in `screens/rx/POS.jsx`): the patient `<select>` gained a
  "+ New patient (fill details)" option → a dashed-border form (name/age/sex/pregnant+trimester/
  allergies/chronic) with a **GDPR Art. 13 privacy notice + a consent checkbox that GATES Save**
  (disabled until name + "patient informed"). Save mints a `P-N####` id, adds to POS-local
  `patients` state, selects them, the **safety engine runs on them**, and an audit entry
  `New patient intake (Art. 13)` is logged.
- Verified live (owner, eval): dosing grid Ciprobay BID→2 cells, QID→4 cells, Edit toggle 4→3,
  freq-driven; new patient "Maryam Test" (pregnant) → created/selected/`P-N3440` → pregnancy block
  fired (Ciprobay) → Art.13 audit; Save gated until name+consent. Build passes; 0 console errors.
- **>>> PHASE 1 NOW 100% COMPLETE (incl. the two deferred POS extras). Ready for Phase 2. <<<**

## Phase 2 — backend schema + RLS (2026-06-21) — Supabase, EU/Frankfurt, Jordan-first
Decisions (via AskUserQuestion): first market **Jordan/MENA**, host **EU/Frankfurt `eu-central-1`**
(PDPL≈GDPR, build to GDPR bar); delivery = **migrations + guide in the repo** (co-founder applies it on
their own Supabase account — I can't log in for them). Roadmap "My next decisions" filled in.
- **Built `supabase/`** — a standard Supabase layout: `migrations/0001..0010`, `seed.sql`,
  `seed_demo.sql`, `tools/gen-seed.mjs`, `README.md` (beginner setup guide).
- **Migrations (each table CREATE + `enable row level security` + policies, self-contained):**
  - `0001_init` extensions (pgcrypto) + domain enums (rx_role, academy_role, app_module, drug_type,
    interaction_severity, sale_status, pay_status, audit_risk, loyalty_tier) + `set_updated_at()` +
    `deny_mutation()` (append-only guard).
  - `0002_identity_and_roles` `pharmacies`, `profiles`(1:1 auth.users), `staff`(RX membership + payroll
    comp), `academy_members`, `role_permissions`(matrix). **Auth helper fns** `auth_role()`,
    `auth_pharmacy()`, `auth_academy_role()`, `is_owner()`, `has_module(app_module)` — all SECURITY
    DEFINER so policies can read staff WITHOUT RLS recursion. `handle_new_user()` trigger auto-creates a
    profile on signup.
  - `0003_catalog` `suppliers`, `drugs`(catalog + live stock cols shelf/wh/quarantined/min),
    `drug_interactions`. Read = any staff; write = owner/`drugs`/`inventory`.
  - `0004_patients` `patients`(PII/Art.9 + Art.13 consent fields), `patient_meds`. Tightest scope:
    `has_module('patients')` AND same pharmacy; DELETE = real Art.17 erasure (meds cascade).
  - `0005_sales` `sales`, `sale_items`, `campaigns` + `v_sales_daily`/`v_top_sellers` views
    (security_invoker). Read sales='sales'|'pos'; insert='pos'; void(UPDATE)=owner; no delete.
  - `0006_inventory` `stock_movements` (append-only via deny_mutation trigger). Insert='inventory'.
  - `0007_payroll` `payroll_runs`, `payroll_lines` — module 'payroll'.
  - `0008_audit` `audit_log` **append-only + SHA-256 hash-chained** (prev_hash→row_hash via
    `audit_hash_chain()` BEFORE INSERT; UPDATE/DELETE blocked by RLS + trigger) = Art.5(2). `sign_ins`.
  - `0009_academy` `teaching_cases`, `exam_papers`, `exam_questions`(answer key academic-only),
    `exam_attempts`; `exam_questions_public` owner-rights view hides `answer_idx`, re-gated to academy
    members + revoked from anon ("zero-leak" exams).
  - `0010_functions` `dispatch_stock`/`receive_stock`/`dispose_stock` RPCs = server port of
    lib/inventory.js (update drugs + log stock_movements + write audit, atomically; SECURITY INVOKER so
    RLS applies; `is_expired()` GDSP guard blocks dispatch of expired batches).
- **Seeds generated from the real app data layer** (`node supabase/tools/gen-seed.mjs`): `seed.sql` =
  pharmacy + role matrix + 5 suppliers + 14 drugs + 22 interactions + 4 campaigns (UTF-8 β/·/→/↑ clean).
  `seed_demo.sql` = DEMO ONLY: 8 staff (all 7 roles), 6 patients, 9 home-meds, 6 audit entries — clearly
  marked "never load in production".
- **Verified:** all 10 migrations + both seeds parse clean against the real PostgreSQL grammar
  (pg-query-emscripten WASM parser — no Docker/psql/supabase-CLI available in this env, so NOT yet
  applied to a live DB; that's the co-founder's step per supabase/README.md). Demo passwords 1–7 are gone.

User requested a large feature batch. Rule: checkpoint here continuously; if the session
ends (usage cap), resume from this file in the next session.

## Batch 3 (2026-06-19) — user requested 6 more changes
Scripts: feat_batch3a.ps1 (done), feat_batch3b dosing (todo), feat_audit (todo). PS gotcha:
do NOT name a helper function `R` — it's the Invoke-History alias and aliases outrank
functions. Used `RepOne`.
- [x] Sidebar moved to top + compacted (header padding 12px16px9px, nav 4px10px14px, group
  marginBottom 6 + label pad "0 10px 6px").
- [x] POS Proceed-despite-alerts: button under "Override blocked" → override modal lists active
  alerts (pregnancy/allergy/major DDI/expired) + required justification textarea → on dispense
  unshifts QA audit entry act:"Override dispense" risk:"crit" with who+alerts+reason, clears
  basket, toast. Guard: empty justification won't dispense. Verified end-to-end.
- [x] POS manual discount: number input (0-100%) next to 10/20/30 chips.
- [x] POS side effects: now a labelled "SIDE EFFECTS" block, coral badges, shows ALL (was 4).
- [x] POS dosing schedule (feat_batch3b.ps1): 5 day-times Morning08:00/Noon12:00/Afternoon16:00/
  Evening20:00/Night22:00 (PRN column removed); per-drug freq selector OD/BID/TID/QID via
  FREQMAP (OD=Morning, BID=Morning+Evening, TID=M+Noon+Eve, QID=M+Noon+Aft+Eve); SS derived
  from freqSel||defFreq(slot-count); DDI separation + manual edit still work. printPlan +
  in-app print modal rewritten patient-friendly (plain language: "Take 4 times a day / When:
  08:00 (morning)... / Keep 2 hours apart from milk..."). Verified QID fills 4 slots + print.
- [x] Audit & QA AI (feat_audit.ps1): new "Audit records" tabbed card above the existing
  immutable timeline. 6 windows: Drugs dispensed (drug/type/who/date/time/barcode/shelf/
  community price/cost price/expiry), Price edits (drug/who/old/new/date/time), Stock receive
  (drug/qty/received by/dispatched by/date/time/expiry), Invoice records (id/status Completed|
  Voided/who/datetime/line items/total + Print button -> window.open invoice), Safety blocks
  (drug/patient/reason/severity/who/datetime), Report exports (name/format/range/who/datetime).
  Generic ATbl(cols,rows) renderer + seed data auditDisp/Price/Stock/Inv/Safety/Report.
  Original timeline+QA scores+transcripts preserved below. All verified, no console errors.

## BATCH 3 COMPLETE (2026-06-19) — all 6 changes done + verified, 0 mojibake, file 960KB.

## COMPLIANCE / PRIVACY WORK (2026-06-19) — co-founder goal: global-ready MedTech
Skill route: gdpr-dsgvo-expert + quality-manager-qms-iso13485 (manually installed in ~/.claude/skills).
- Scoping done: Therapion = pharmacy mgmt app, NOT a medical device → ISO 13485 only applies IF the
  Rx-AI clinical module is classified as a device (open question; use mdr-745/fda skills to decide).
  GDPR applies if serving EU residents; Jordan PDPL otherwise (same principles). Build to GDPR bar = global.
- STEP 1 DONE: DPIA generated at compliance/Therapion-DPIA.md (DPIA mandatory; 5 risks; build list).
  FINALIZED 2026-06-19 with controller decisions: legal basis Art.9(2)(h)+6(1)(b)/(c), marketing 6(1)(a);
  retention 10yr patient records / 24mo loyalty / 12mo logs (confirm vs national law); necessity+
  proportionality answered; DPO flagged MANDATORY at production scale (Art.37(1)(c)); sign-off block
  filled (co-founder name + counsel ratification pending); next review 2026-12-19. Added Section 12 decisions
  table. Open items before production: DPO appoint, encryption+backend+auth, privacy notice, AI guard,
  cascade-erase. Doc clearly marked "not legal advice; ratify with counsel/DPO".
- STEP 2 IN PROGRESS (script .claude/feat_privacy_rights.ps1, backup Therapion.html.bak4):
  - [x] Patient Export (Art.15/20) — downloads full record JSON (therapion-patient-<id>.json) + audit log.
  - [x] Patient Erasure (Art.17) — two-step confirm, splices Ku, moves selection, audit log. Verified 6->5.
  - DATA RIGHTS bar added to Nae patient detail (Export data / Erase patient / "GDPR Art. 15/17/20").
  - Both actions unshift to $1 audit feed (accountability Art.5(2)). No console errors.
  - KNOWN LIMITATION (honest): erasure removes the canonical patient record (Ku) but the CRM section
    (zae) has SEPARATE seed data still showing "P-1042" — real Art.17 needs CASCADE erasure across all
    stores (CRM, sales history, audit refs). Flagged as next refinement.
  - [x] Privacy notice (Art.13) BUILT (script .claude/feat_privacy_notice.ps1): GDPR Art.13 notice
    block in the new-patient intake form (what/why/Art.9(2)(h)/retention/sharing/rights) + a required
    "Patient informed" checkbox that GATES Save (Save disabled until name + consent ticked) + stamps
    "Privacy notice given at intake (GDPR Art. 13) on <date>" into the patient record. Verified end-to-end,
    no console errors. npForm gained `informed` flag.
  - [x] AI identifier guard / Chapter-V transfer protection BUILT (script .claude/feat_ai_guard.ps1):
    scrubPII(s) runs at the top of Cae() on BOTH system + user prompts. Redacts real patient identifiers
    by split/join against the live Ku roster (name->"the patient", id->"[patient-id]", phone->"[phone]")
    — NO regex, so zero backslash/JSON/encoding risk. Bumps window.THERAPION_AI_SCRUBS counter when it
    fires. VERIFIED live: searched patient "Layla" in encyclopedia, intercepted outgoing request body =
    {"role":"user","content":"Term: the patient\nDepth: standard"} — name redacted, counter=1, no errors.
    DPIA Section 12 row 6 updated to reflect this. So no identifiable patient data can reach the US AI
    endpoint even if a future feature includes it.
  - [x] Cascade-erase BUILT (script .claude/feat_cascade_erase.ps1): root cause was a re-render gap,
    NOT data duplication — zae's loyalty list already reads Ku live. Added PatCRM wrapper that owns a
    version state + passes onChange to Nae; erasePatient now calls onChange() so the CRM sibling
    re-renders. Route renders PatCRM (keeps the -46 spacing). VERIFIED: erasing Layla removes her from
    BOTH the patient list AND the CRM loyalty list in one action (no "P-1042" lingering), count 6->5,
    no errors. Art. 17 now visibly clean across the merged module.
  - STEP 2 COMPLETE for all client-side privacy features. PRODUCTION/backend (cannot be done in a
    single static file): real authentication, encryption at rest/in transit, server-side persistence,
    DPA/SCCs with processors, breach-detection. See chat explanation 2026-06-19.
- STEP 3 (DSAR tracker) pending — for when real patients exist.
NOTE: prototype erasure resets on reload (Ku is in-memory seed). Real persistence needs a backend DB.

## Dispense flow + polish (2026-06-17, script .claude/feat_dispense_polish.ps1)
- POS "Complete dispense" now wired: when not blocked, generates TX id, unshifts a Dispense
  entry into $1 (audit feed → shows in notifications + Audit module), clears basket, resets
  discount, shows a fixed success toast ~4.2s ("Dispensed · TX-xxxx · N items · JD x · logged
  to audit"). Guarded: when alerts active (button says "Override blocked") clicking does
  nothing. Verified both paths. NOTE: audit log is in-memory ($1), resets on reload.
- Patients & CRM: wrapped the CRM section (zae) in a div with marginTop -46 to absorb the
  doubled lr page padding between the two stacked sections. Verified applied + both render.
- AI call Cae() refactored proxy-ready (non-breaking): endpoint/key/model now overridable
  via window.THERAPION_AI_ENDPOINT / THERAPION_AI_KEY / THERAPION_AI_MODEL; adds x-api-key +
  anthropic-version + anthropic-dangerous-direct-browser-access headers ONLY when a key is
  set; model id bumped claude-sonnet-4-20250514 -> claude-sonnet-4-6. With nothing configured
  it still calls the API directly and falls back to demo content (verified encyclopedia loads,
  no console errors). To enable live AI: set window.THERAPION_AI_ENDPOINT to a backend proxy
  (recommended) or window.THERAPION_AI_KEY for direct browser calls.

## Notification bell + Food-drug engine (2026-06-17, script .claude/feat_notif_fdi.ps1)
- Header bell (Ei icon) is now a clickable button → dropdown panel "Activity & QA audit":
  QA AUDIT TRAIL feed from $1 (risk-colored dots, crit shows "· flagged"), RECENT SIGN-INS
  from localStorage thp_signins, and an "Open full audit trail" button (gated by canAudit =
  Owner or role perms include "audit"; navigates via new setRoute prop passed into Tae).
  Verified: opens, shows feed, flags crit, navigates to audit route, closes.
- POS: new "Food–drug interactions" card (FDI ENGINE) under the DDI card, styled like it.
  foodFlags = basket drugs with food.level != "any"; per-drug badge (Separate/avoid =
  danger, Empty stomach/Before food/Caution = warn, With food = info) + "brand ↔ food" +
  the drug's food.text. Counter "N to counsel". Verified with Ciprobay+Eltroxin = "2 to
  counsel" (Separate/avoid + Empty stomach).
- LESSON REINFORCED: literal non-ASCII (·, –, ↔) in a .ps1 gets ANSI-corrupted by PS 5.1,
  AND `\uXXXX` typed into tool params gets JSON-decoded to the glyph before reaching the
  file. Robust fix used here: ASCII placeholder tokens (@DOT@/@ND@/@ARR@) in the .ps1,
  substituted with [string][char]0xNNNN at runtime. Verified .ps1 had 0 non-ASCII bytes and
  HTML has 0 mojibake markers after.

## Debug sweep result (2026-06-17)
Full sweep done: all 9 RX routes (owner) + all 4 academy routes (academic) + AI features
(Case Generator, Encyclopedia auto-run) + roles (assistant/auditor) + theme toggle +
sidebar collapse. ZERO console errors anywhere, zero encoding artifacts (mojibake fixed),
supplier data integrity OK (all 14 drug.supplier match the 5 seeded suppliers), no leftover
placeholders. Findings that are NOT bugs (pre-existing design / cosmetic):
- AI features (Encyclopedia/Case Generator/etc) call api.anthropic.com directly from the
  browser via Cae() with NO api key + missing x-api-key/anthropic-version headers → always
  fails (CORS + 401) and falls back to bundled demo content. No key is leaked (good). To make
  live AI work needs a backend proxy holding the key. Model id in bundle is stale
  (claude-sonnet-4-20250514) but moot until a proxy exists.
- "Complete dispense" POS button has no onClick (prototype never wired an actual sale) — does
  not error.
- Patients & CRM merged route stacks two full sections (Patient Profiles + CRM & Loyalty)
  each with its own lr padding under the page header — reads fine, just a little extra spacing.
- Minified vendor code contains the strings undefined/NaN/[object Object] (normal React/
  recharts internals) — not rendered to users.

## How to work on this codebase
- Single-file app: `Therapion.html` (~900KB, minified React bundle inlined).
- Pristine pre-batch backup: `Therapion.html.bak2` (and `Therapion.html.bak` = before the
  earlier safety fixes).
- Editing method: PowerShell ordinal string replacement scripts in `.claude/` (see
  `apply_fixes.ps1` pattern: verify each old string occurs exactly once, replace, write
  UTF-8 no BOM). The Edit tool corrupts literal `\uXXXX` escapes in the file — avoid it;
  always go through PowerShell with `[char]92`-built strings if backslashes are needed,
  and avoid non-ASCII in new code (use \u escapes spelled with [char]92 or plain ASCII).
- App JS lives mostly on line 169 (data: drugs Ht, patients Ku, DDI table _1, sales etc.)
  and line 171 (components: login Lae, role list mN, sidebar Eae+nav Pae, header Tae,
  dashboard Mae, POS Dae, helpers td/eb/Bae, route titles Oae).
- Useful scope names: f.jsx/f.jsxs = JSX factory, oe = React, g = theme tokens,
  ne=Badge, be=Button, ie=Card, de=CardHeader, gg=AlertPanel, at=IconTile, Yu=Field,
  Pi=input style, Ht=drugs, Ku=patients, AN(id)=drug lookup, xt=money fmt,
  yae=DDI pair scan, Ku patients have meds[] (home meds).
- Verify with preview server: `.claude/launch.json` → `therapion-static` (python http.server
  8765), open `http://localhost:8765/Therapion.html`.
- Already shipped earlier this session (keep!): home-med DDI scan + "home med" badge,
  checkout blocked on Major DDI + expired batches, EXPIRED STOCK panel in POS,
  dashboard expiring tile computed from current date (vars homeMeds, majDDI, expBad in POS).

## Feature checklist (status: [ ] todo / [~] in progress / [x] done+verified)

1. [x] DONE+verified (script .claude/feat_entry_signin.ps1): landing has Therapion RX +
   Therapion AI Academy cards, "Get to know us" ghost link kept below chips.
2. [x] DONE+verified: mN has 7 roles w/ pw field; Lae blocks wrong pw, logs sign-ins to
   localStorage thp_signins, shows LAST 4 SIGN-INS (who + weekday/date/time).
3. [x] DONE+verified (scripts feat_entry_signin.ps1 + feat_academy.ps1): AcadLogin
   (Academic pw 1 / Student pw 2). Student nav = Case Generator/Exam Engine/My Cases only;
   Academic adds Encyclopedia. Encyclopedia (Kae{acad}) "Add teaching case" card: Manual/
   database form (title/domain/summary) + From-RX-patient import (Ku dropdown → builds case
   from chronic/allergies/meds) → case library list. Verified import of Layla. Exam Engine
   (Yae{acad}) "Academic paper builder": MCQ/OSCE (existing) + clinical domain select +
   Easy/Medium/Hard/Mixed difficulty + "Assign paper to students" (confirm badge); summary
   line "MCQ - Mixed - Hard difficulty" verified. Student sees NEITHER builder nor
   encyclopedia (verified). Header pregnancy chip already hidden on academy routes (task 4).

ALL 13 FEATURES COMPLETE + verified in preview, zero console errors.

## Mojibake fix (2026-06-13, after the batch)
Root cause: Windows PowerShell 5.1 reads .ps1 files as ANSI (CP1252) when there is no BOM.
Literal non-ASCII chars I typed into the feat_*.ps1 here-strings (en-dash, em-dash, the ↔
arrow, the − minus button, a ✓, and a curly ') were misread at script-parse time and written
into Therapion.html as 3-char mojibake (each shows as "â€..."). Fixed by .claude/fix_mojibake.ps1
which matches each 3-char sequence BY CHAR CODE and replaces with the correct char BUILT FROM
[char]0xNNNN — so the fix script itself is pure ASCII. 6 sequences fixed, verified in-app
(Drug–drug U+2013, Override — U+2014, ↔ U+2194, − U+2212, ✓ U+2713, ’ U+2019), 0 left.
LESSON for future edits: never put literal non-ASCII in a .ps1; use [char]0xNNNN or the JS
\uXXXX escape (the original minified bundle already uses \uXXXX for this exact reason).
   - Student: only Case Generator, Exam Engine, My Cases.
   - Academic: same + Encyclopedia with "add case" (from manual entry/database or import
     from RX patients), + Exam Engine config: question type MCQ/OSCE, clinical domain,
     difficulty easy/medium/hard or mix — to assign to students.
4. [x] DONE+verified (script .claude/feat_sidebar_nav.ps1): fixed arrow button top-left
   toggles aside display none/flex; Dashboard now last in RX nav; academy header no longer
   shows pregnancy chip. NOTE: preview_screenshot times out on this page since these
   changes (page itself healthy, evals fine) — verify via DOM evals.
5. [x] DONE+verified (script .claude/feat_dashboard.ps1 — full Mae splice replacement):
   gross profit owner-only (verified hidden for Pharmacist), Revenue modal (today/14d/30d/
   6m/12m bars), Scripts+Items modal (97 scripts/142 drug items/38 products, top sellers,
   3-day history w/ qty+time, Category mix pie w/ Today/30d/3m/6m chips — switching works),
   AI safety modal (3 blocks today w/ reasons + 14-day bars + total), 14-day chart card
   removed. Mae now takes {go,role}; ene passes role:r.
6. [x] DONE+verified (same script): "Stock & dispatch alerts" card = expired-in-warehouse
   (red, quarantine note) + below-minimum rows ("storekeeper to dispatch") + note that
   alerts are storekeeper-visible. Merged "QA - expiry watch & AI activity" card: PHARMACY
   SHELF and WAREHOUSE columns, badges EXPIRED(red)/<1 MONTH(orange #ff8c42)/<3 MONTHS
   (yellow amber), then QA AI ACTIVITY rows + audit link.
7. [x] DONE+verified (script .claude/feat_pos.ps1 — full Dae splice replacement, 22K chars):
   "+ New patient" option opens inline form (name/age/sex/pregnant+trimester/allergies/
   chronic, comma-separated); Save pushes to Ku with id P-N####, selects them, safety
   engine fires (verified: new pregnant+penicillin patient triggered both panels).
   Search+results live INSIDE basket card; Enter adds top hit and clears; click adds and
   clears. Discount chips 10/20/30% toggle + clear; verified math (9.50 - 20% = 7.60,
   margin minus discount; kicker shows "20% off").
8. [x] DONE+verified (same script): schedAuto staggers interacting basket drugs — rule:
   single-slot drug shifts to a free slot (Marevan Evening→Night verified, note shown in
   "INTERACTION SEPARATIONS APPLIED" box); multi-slot drug drops the colliding slot as
   fallback; last resort "2h apart" note. Manual edit button snapshots auto plan into
   manualS; cells clickable (verified toggle Noon on Marevan); "Back to AI plan" resets.
   Slot headers show 24h times (08:00/12:00/18:00/22:00). Print → in-app white form
   preview modal (patient, date, table w/ X+times, food notes, separations, signature)
   + "Print now" opens printable window (window.open + document.write, ASCII-safe).
9. [x] DONE+verified (script .claude/feat_supplier.ps1): supplier field added to all 14
   drugs in Ht (5 local distributors), "Supplier (local)" tile shows in Drug Intelligence
   detail; also fixed hardcoded expiry-red to date-based there.
10. [x] DONE+verified (script .claude/feat_patients_crm.ps1): nav item renamed "Patients &
   CRM", old crm item removed, route renders <Nae/> + <zae/> stacked in a Fragment;
   verified patient list + loyalty tiers both show.
11. [x] DONE+verified (script .claude/feat_inventory.ps1 — full jae splice; NOTE had a
    stray ]}) tail bracket that broke React mount, fixed via bracket-balance check — always
    run the {}/()/[] balance counter on big JSX splices). Renamed module + nav + title.
    Tabs: All stock | Dispatch | Suppliers & PO | Expiring. Dispatch workflow verified:
    storekeeper "Request dispatch" → "Pending QA" (Approve hidden for storekeeper) → owner/
    auditor "Approve QA" → "Dispatch" → "Dispatched". Suppliers tab: 5 seeded suppliers
    (contact/mobile/email), add-supplier form, per-supplier PO modal with qty inputs + live
    total (50×3.10=155 verified) + Generate PO (printable window). Status column shows
    expiry + pharmacy qty. ALSO: lowered Marevan shelfQty 24→12 and Zithromax 29→14 (below
    min 20) so dispatch/alerts have demo data. role passed as {role:r}.
12. [x] DONE+verified (script .claude/feat_sales.ps1): added "Discounts given (MTD)" KPI
    (JD 1,240, 3.1% of rev) + "Procurement spend by supplier" card (5 suppliers w/ bars +
    discount-impact note tying POS discounts to net margin). Verified renders, no errors.
13. [x] DONE+verified (script .claude/feat_roles.ps1): added modDefault/getPerms/roleKey
    lib before Hae; new "Module access (enforced)" matrix in Roles & Access (owner toggles
    modules per role, Owner column + management row locked, Save → localStorage thp_perms);
    ene RX nav filters Pae[0].items by getPerms()[roleKey(r)] (dashboard always on,
    management owner-only). Verified: Assistant default nav = POS/Drugs/Patients&CRM/Dash;
    owner granted Assistant "sales" → saved to thp_perms → Assistant next sign-in shows
    Sales. Defaults: Owner=all; Pharmacist=all but payroll+roles; Assistant=pos/drugs/
    patients/dashboard; Accountant=sales/payroll/dashboard; Storekeeper=inventory/dashboard;
    Delivery=pos/dashboard; Auditor=audit/inventory/drugs/dashboard. Cleared test perm after.

## Session log
- 2026-06-13: tasks created, plan written. Starting feature 1+2 (entry split + RX sign-in).
