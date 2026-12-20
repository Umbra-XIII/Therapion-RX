**From:** Muataz Obaidi (founder) **To:** Anas Nweiran (GitHub Umbra-XIII), taking over the project fully **Date:** 2026-12-19 **Prepared by:** Claude Opus 5.5 from the repository, its documents, and the project's working notes. Every status line marked **(verified 2026-12-19)** was checked live on the day this was written.

> **How to use this document.** Read §1–§4 on day one. They cover what the product is, where it stands, what access you need, and your first-week checklist. Use the rest as a reference: §15 lists the native handoff files, §16 every connector, service and tool used, §17 the work history, and §18 what doesn't transfer automatically. The repository is the project's memory: PROGRESS.md is the dated log of every change, and AGENTS.md holds the rules every AI coding agent must follow on this repo.

------------------------------------------------------------------------

# 1. The short version

**Therapion** is a pharmacy management platform with two products:

- **Therapion RX** runs the pharmacy: point of sale with clinical safety checks, drug catalog, patients and CRM, inventory and warehouse, sourcing, sales analytics, payroll, roles, and an audit trail. A Settings area holds the pharmacy-wide configuration.

- **Therapion AI Academy** is a clinical teaching tool: a case generator, an exam engine with server-side grading, a drug encyclopedia, and a case library.

The first market is **Jordan / MENA**. The founder's stated goal is *"the best pharmacy Rx system and the best case-generator system in the world."* The direct competitor is **Aumet "Pulse"** (aumet.com, Jordan).

**Where it stands:** a working React web app connected to a live Supabase database in Frankfurt. It runs locally and is not deployed to a public URL yet. The project is in the **"Act 2" feature phase**. Features are added one "wave" at a time. Wave 1 (dashboard redesign, new navigation) and the first Wave 2 item (**Settings + guided pharmacy setup**) are shipped. **Real AI (an LLM) is deliberately the last phase.** No AI service is called anywhere in the app today.

**Ownership:** this is a **full takeover by Anas Nweiran** (GitHub Umbra-XIII, already the app's Pharmacist). The founder transfers the GitHub repository, the Supabase project and the app's Owner role to him, then steps out. §3 is the step-by-step. **Timing:** the founder has postponed the transfer for now and remains the owner until it happens. Anas starts from a copy of the project files (a ZIP package).

**The single most important rule:** the database's Row-Level Security is the only real security boundary. The browser app is public by design. See §7.

------------------------------------------------------------------------

# 2. Status snapshot

| **Area** | **State** |
|----|----|
| Frontend (app/) | React 19 + Vite 8. Lint: 0 problems. Production build: green **(verified 2026-12-19)** |
| Backend | Supabase project **"Therapion RX 2"**, ref zhccqkkruseswjqsabdb, region Frankfurt eu-central-1, free tier. Up and healthy **(verified 2026-12-19)** |
| Database migrations | 0001–0015 applied. **0016 (Settings) is NOT applied** **(verified 2026-12-19)** — see §9 item 1 |
| Anonymous access | Locked out of every table **(verified 2026-12-19)** |
| Public sign-ups | **Disabled** **(verified 2026-12-19)**. Older docs list this as pending; it's done |
| Weak passwords | Rotation **unconfirmed** — see §9 item 2 |
| Deployed URL | None yet (roadmap step 4) |
| Real patient data | None, and there shouldn't be any until the hardening step is done |
| Offline copy | Therapion-app.html = the whole app in one double-clickable file (still needs internet to log in) |
| GitHub | github.com/realvlt2000-code/Therapion (**private**), branch main |

------------------------------------------------------------------------

# 3. Full ownership transfer

**Anas Nweiran (GitHub: Umbra-XIII) is taking over the project fully.** The founder hands over the code, the database, and the app's Owner role, then steps out. Do the five steps **in this order**: each one keeps a working owner in place, so nobody gets locked out. Steps 1–4 need the founder; step 5 is Anas's. "You" below means Anas.

> **Status (2026-12-19): postponed.** The founder will start these steps later. Until then the founder stays the owner, and Anas works from the ZIP package he was sent. It includes app/.env, so the app runs locally right away (§5).

## Step 1: Promote your existing account to Owner (founder, ~5 minutes)

You already sign in to Therapion RX as the Pharmacist "Anas Nweiran". The database allows one staff row per login, so **promote that row**; don't create a new login or a second row.

1.  Supabase → **SQL Editor** → **New query**. Paste this and click **Run**: A row Anas Nweiran · owner must appear under the query.

> update public.staff set role = 'owner'
>
> where full_name = 'Anas Nweiran' and role = 'pharmacist'
>
> returning full_name, role;

1.  Check: select full_name, role, active, user_id is not null as linked from public.staff; Your row must read Anas Nweiran · owner · true · true (see §13, lesson 4). If step 1 showed "Success. No rows returned" instead, your row is stored under a different name or role: find it in this list and rerun step 1 with those exact values.

2.  Sign out and back in. **Roles & Access** and **Settings** must open; they're owner-only.

3.  As Owner, your password guards everything: make sure it's strong and known only to you.

## Step 2: Move the Supabase project into your organization (founder, ~10 minutes)

1.  You create your own Supabase account and organization (the free plan is fine), then invite the founder to it as **Developer**. Your organization needs room for the project: the free plan allows two active free projects per Owner/Administrator.

2.  The founder accepts with the **same account** that owns "Therapion RX 2".

3.  The founder opens the project → **Project settings → General → Transfer project** → picks your organization under **Select Target Organization** → **Transfer Project**. The button stays disabled until every check passes; the dialog says what blocks it.

4.  **Nothing breaks:** the URL, project ref, API keys, data and logins stay the same, with no downtime for a free-to-free transfer. A transfer **can't be undone**.

5.  You remove the founder from your organization afterwards.

**If the transfer is blocked:** the founder invites you as **Owner** of their existing organization; once you accept, the founder leaves it. An organization must always keep one Owner, so this works only after you're an Owner.

## Step 3: Transfer the GitHub repository (founder, ~5 minutes; you accept within one day)

1.  The founder opens realvlt2000-code/Therapion → **Settings** → **Danger Zone** → **Transfer** → **Specify an organization or username** → types **Umbra-XIII** → types Therapion to confirm → **I understand, transfer this repository**. (Checked 2026-12-19: Umbra-XIII is Anas Nweiran's user account and has no public repo named Therapion. A private repo with that name would also block the transfer, so check yours first.)

2.  You accept from the confirmation email **within one day**, or the request expires.

3.  Check that the repository is still **Private**.

4.  Old links and git remotes redirect automatically. Still update your clone: git remote set-url origin https://github.com/Umbra-XIII/Therapion.git. Never create a new repository at the old address: that permanently breaks the redirects.

5.  GitHub automatically adds the founder as a collaborator; remove them when you're ready.

## Step 4: What the founder hands over outside the repo

- This handoff: share the Claude Docs copy, or send Therapion-Handoff.docx.

- Nothing else to send for the app: after step 2 you read the project URL and the **publishable key** for app/.env from your own dashboard (Project Settings → API keys). **Never** put the service_role / "secret" key in the app.

- Anything that exists only in the founder's head: Ph Business ideas, wave-2 priorities, supplier and pharmacy contacts, business context.

- **Legal and business transfer is separate** from this repo: the company, intellectual property, contracts, and the DPIA controller sign-off. Arrange it with a lawyer.

- **Not included:** the separate Therapion-P product (§14) stays with the founder unless you agree otherwise.

## Step 5: Lock it down (you, after steps 1–3 work)

1.  **Deactivate the founder's app account.** Don't delete their staff row: sales, payroll and the append-only audit log point to it, and the database blocks the delete. A row Muataz Obaidi · false must appear under the query. This cuts off all data access at once. The old login can still sign in but sees nothing.

> update public.staff set active = false
>
> where full_name = 'Muataz Obaidi' and role = 'owner'
>
> returning full_name, active;

1.  **Optional, irreversible:** delete the founder's login in Authentication → Users. Their staff row and history stay. If the database refuses, keep the login: step 1 is enough.

2.  **Reset the database password** in the project's Database settings. The founder chose it.

3.  **Reset the Academy test accounts' passwords**, or delete those test accounts.

4.  Remove the founder as a GitHub collaborator and from your Supabase organization.

5.  **Update the docs:** add a PROGRESS.md entry for the handover, and put your name where the founder's stands as decision-maker (AGENTS.md §1 and §8, the DPIA sign-off).

**AI agents:** Claude Code and OpenAI Codex both read AGENTS.md automatically. The founder's Claude memory stays on the founder's computer; everything that matters is in the repository docs (§18).

**App accounts after the transfer:**

| **Who** | **Role** | **Side** | **After step 5** |
|----|----|----|----|
| Anas Nweiran | **Owner** (was Pharmacist) | RX | Active |
| Muataz Obaidi (founder) | Owner | RX | Deactivated |
| academic@therapion.app | Academic (teacher) | Academy | Test account: reset or delete |
| student@therapion.app | Student | Academy | Test account: reset or delete |

After the promotion the app has no Pharmacist account. Add one when you hire: create the login in Authentication → Users, then a staff row (SQL in supabase/README.md, step 4).

**Never put passwords in documents or chats.**

------------------------------------------------------------------------

# 4. Your first week

1.  Unzip the project package the founder sent and run the app (§5). The ownership transfer in §3 comes later, when the founder is ready.

2.  Read AGENTS.md (the rules) and the top block of PROGRESS.md (the resume pointer).

3.  **Apply migration 0016.** Until the transfer the founder runs it; afterwards you can. Settings then saves pharmacy-wide instead of on one device. Steps are in §9.

4.  Make sure the old passwords are reset (§3, step 5).

5.  Log in as owner and click through every module. §8 lists what's live and what's a stub.

6.  **The DPIA (privacy assessment) is due for its scheduled review today (2026-12-19).** See §9, item 6.

7.  **You now decide the next feature** (§10, "Now" lists the candidates). The founder worked one feature at a time: specify → build → verify → commit → next. That kept the project stable, and it's worth keeping.

------------------------------------------------------------------------

# 5. How to run it

You need Git and Node.js **20.19+ or 22.12+** (Vite 8's requirement; the founder's machine runs Node 24).

**From the ZIP package:** unzip it, open a terminal in the Therapion folder, and skip the git clone and .env lines below: the package already contains app/.env. Start with npm install --prefix app. Just to look at the app, double-click Therapion-app.html.

> git clone https://github.com/realvlt2000-code/Therapion.git
>
> cd Therapion
>
> npm install --prefix app
>
> \# copy app/.env.example to app/.env and fill in the two values from §3
>
> npm run dev --prefix app \# → http://localhost:5173
>
> npm run lint --prefix app \# must report 0 problems
>
> npm run build --prefix app \# must succeed (a "chunk \> 500 kB" warning is normal)

- .claude/launch.json pins a dev server to port **5180** (therapion-vite) for AI agents' browser previews, because another session may hold 5173.

- **Supabase free tier:** projects can be paused after roughly a week of inactivity. If login suddenly fails for everyone, open the Supabase dashboard and restore the project.

------------------------------------------------------------------------

# 6. Repository map

| **Path** | **What it is** |
|----|----|
| app/ | **The product.** The React web app (details below) |
| supabase/migrations/0001…0016 | The database schema, security policies, and server functions, applied in order |
| supabase/seed.sql | Reference data: pharmacy, drug catalog (14 drugs), 22 interactions, 5 suppliers, role matrix, CRM campaigns |
| supabase/seed_demo.sql | Fictional demo patients and staff. **Never load into a database with real patients.** It's not loaded on the live project |
| supabase/tools/gen-seed.mjs | Regenerates both seed files from the app's data layer |
| supabase/README.md | Step-by-step backend setup guide, including how to link a login to a staff record |
| AGENTS.md | **Rules for every AI coding agent** (Claude, Codex, others). Kept current |
| PROGRESS.md | **The dated log of every change and decision.** The RESUME block at the top is the live status |
| HANDOFF.md | This document |
| CODE-REVIEW.md | Full code review (2026-07-02). Every item is resolved |
| SECURITY-REVIEW.md | Security review (2026-07-02). Verdict: sound. Lists the founder's dashboard actions |
| Therapion-Architecture-Roadmap.md | Original production roadmap (Phases 0–6). §10 explains how the founder re-ordered it |
| compliance/Therapion-DPIA.md | Data Protection Impact Assessment, with the founder's controller decisions |
| compliance/Therapion-Notes.md | Plain-language compliance notes (GDPR, ISO 13485 scoping, what's built) |
| Therapion-app.html | Generated single-file copy of the current app (≈870 KB). Regenerate after app changes |
| tools/export-single-file.mjs | Rebuilds Therapion-app.html from the build: npm run build --prefix app then node tools/export-single-file.mjs |
| Therapion-Handoff.docx | Word copy of this handoff, for sending |
| Therapion.html | The **old** pre-React prototype. Reference only. Never overwrite it |
| README.md | Entry point (points here) |
| .claude/\*.ps1, .claude/\*.mjs | Historical scripts used to edit the old prototype. Not needed for the React app |

## Inside app/src/

| **Path** | **What it is** |
|----|----|
| App.jsx | Top-level view machine: landing → RX or Academy login → app. Restores sessions on reload |
| screens/Landing.jsx, RxLogin.jsx, AcademyLogin.jsx, LoginScreen.jsx | Entry and login screens (real Supabase email + password) |
| screens/RxApp.jsx | RX shell + routing (a route state string, no router library). Filters the nav by role |
| screens/AcademyApp.jsx | Academy shell + routing |
| screens/rx/\*.jsx | One file per RX module: Dashboard, POS (+ DosingSchedule), DrugIntelligence, PatientsCRM, Inventory, Sourcing, Marketplace, Sales, Payroll, Roles, Audit, Settings, ModulePlaceholder |
| screens/academy/\*.jsx | CaseGenerator, ExamEngine, Encyclopedia, MyCases |
| lib/db.js | **All database access** (≈40 mapper functions). Screens never talk to Supabase directly |
| lib/supabase.js | Creates the Supabase client from app/.env |
| lib/safety.js | The clinical safety engine (rule-based): pregnancy, allergy, expiry, drug–drug and food–drug checks |
| lib/inventory.js | Shared live stock store + stock RPC calls + expiry/stock status helpers |
| lib/settings.js | Settings load/save, with a device-draft fallback until migration 0016 is applied |
| lib/useLoad.js | The standard fetch-on-mount hook (data / loading / error / retry) |
| lib/audit.js, lib/cases.js, lib/signins.js | Audit writes, teaching-case store, sign-in log |
| lib/storage.js | Safe browser-storage helpers: where storage is blocked (app previews, mail/chat previews), the app still opens instead of showing a blank page |
| data/\*.js | Navigation, role matrix defaults, and static helpers/seed shapes |
| components/ | Design-system pieces: ui.jsx (Card, KpiTile…), atoms.jsx (buttons, chips), Icon.jsx, shell AppShell/Header |
| theme.js, index.css | Design tokens (dark default + light theme), fonts, animations |

------------------------------------------------------------------------

# 7. How it works (architecture)

**Shape:** a React single-page app talks directly to Supabase (Postgres + Auth). The data path is always **screens → lib/ → lib/db.js → Supabase**. There's no custom backend server. Server-side logic lives in Postgres functions ("RPCs").

**Security model.** The app bundle and its public key are visible to anyone, and that's by design. Protection comes from **Postgres Row-Level Security (RLS) plus grants**:

- Every table has RLS on. Business data is scoped to *your pharmacy* and *your role's modules* via helper functions auth_pharmacy(), has_module(), and is_owner() (migration 0002).

- The role → module matrix lives in the role_permissions table. The owner edits it in *Roles & Access*. Defaults:

| **Role**    | **Modules**                                              |
|-------------|----------------------------------------------------------|
| Owner       | everything, including Roles & Access and Settings writes |
| Pharmacist  | POS, Drugs, Patients, Inventory, Sales, Audit            |
| Assistant   | POS, Drugs, Patients                                     |
| Accountant  | Sales, Payroll                                           |
| Storekeeper | Inventory (+ Sourcing)                                   |
| Delivery    | POS                                                      |
| Auditor     | Audit, Inventory, Drugs                                  |

- Logged-out (anonymous) requests are denied on every table.

- The **audit log is append-only and SHA-256 hash-chained**: rows can't be edited or deleted, and the actor's name is stamped by the server, not the browser.

- **Sensitive operations run as server functions:** complete_sale (atomic POS dispense with server-side prices, stock check, shelf decrement, stock movement, sealed audit entry), submit_exam (grades exams server-side so students never see the answer key), and dispatch_stock / receive_stock / dispose_stock (warehouse movements).

**Rule for every new table or function:** RLS on, policies scoped by pharmacy + module, explicit GRANT to authenticated, nothing for anon, and append-only if it's a log. SECURITY DEFINER functions must pin search_path = public, extensions and re-check permissions inside. AGENTS.md §3 has the full pattern.

**Frontend conventions:** no router, chart, or state libraries (charts are small inline SVGs). Fetch-on-mount uses useLoad with a RetryNotice on failure. Features that aren't built yet are **honest stubs**: real buttons that show a "arrives in a later wave" message, never fake data under a "LIVE" label. Keep lint at 0.

------------------------------------------------------------------------

# 8. Feature inventory

## Therapion RX (13 navigation items, in this order)

| **Module** | **What it does** | **State** |
|----|----|----|
| **Dashboard** | Welcome + numbered "stations": 01 Sales overview (today's revenue, dispenses + units, owner-only gross profit, total customers) · 02 Quick actions · 03 Warehouse overview (top dispatched) · 04 AI QA Audit (three colour-coded panels: stock & dispatch alerts, expiry watch, latest audit activity) · 05 Mall market overview · 06 Trending brands | Live data. Ph Mall / PR / offer tiles are stubs |
| **Point of Sale** | Patient picker + new-patient intake (GDPR consent gate), basket, discounts, the safety engine (pregnancy / allergy / expired-stock blocks, drug–drug incl. home meds, food–drug), counselling cards, override with mandatory justification (audited), dosing schedule with patient-friendly print | Live. Dispense is atomic via complete_sale |
| **Drug Intelligence** | Catalog with full drug detail: dosing, timing, food, pregnancy, side effects, interactions | Live (14 drugs) |
| **Patients & CRM** | Patient profiles + GDPR rights (export Art. 15/20, erase Art. 17, both audited); loyalty tiers; campaigns | Live. Campaign *sending* waits for Phase 4 |
| **Inventory & Warehouse** | All stock (FEFO order), Dispatch (warehouse → shelf), Receiving (4-point inspection, pass/quarantine), Expiring & Quarantine (write-off) | Live via stock RPCs |
| **Sourcing** | Supplier contacts + generate a printable purchase order | Supplier info is static. POs aren't saved yet (no PO table) |
| **Marketplace (Ph Mall)** | Teaser screen | Stub |
| **Ph Business** | Placeholder | Stub, no spec yet |
| **Sales & Analytics** | Month-to-date KPIs, 14-day revenue chart, top sellers, transactions, CSV export | Live. "Procurement spend" card is labelled sample |
| **Payroll** | Staff register, pay one, run payroll | Live |
| **Roles & Access** | Owner-editable role × module matrix | Live |
| **Audit & QA AI** | Immutable hash-chained log (live) + tabbed category records | Log live. Category tabs are labelled sample |
| **Settings** | Six-station guided setup: identity · regional defaults (Jordan: JOD, Asia/Amman, English/Arabic, DD/MM/YYYY) · checkout (tax, payment methods) · operations (shifts, delivery, warehouse) · receipts & labels (live preview) · stock safety (FEFO, expiry windows, low-stock) | Built. **Saves only to the device until 0016 is applied** |

## Therapion AI Academy

| **Module** | **State** |
|----|----|
| **Case Generator** | Generates clinical vignettes from templates by domain and difficulty. Saving to the live database works |
| **Exam Engine** | Academic builds and assigns papers. Student answers and the server grades ("zero-leak"). Live and verified |
| **Encyclopedia** (academic only) | Articles built from the live drug catalog. Add teaching cases manually or from an anonymised patient |
| **My Cases** | Case library + scores + common-mistakes analytics. Live |

**About "AI" in names:** "Rx-AI", "AI QA Audit", and the Academy generators are currently **rule-based or template-based**, with no LLM. Making them real AI is Phase 4 (§10).

------------------------------------------------------------------------

# 9. Open items you inherit

1.  **Apply migration 0016.** Without it, Settings saves only on one device. Supabase dashboard → project **"Therapion RX 2"** (not the separate Therapion-P project, where it was once run by mistake with no effect) → SQL Editor → paste supabase/migrations/0016_pharmacy_settings.sql → Run. Check: select branch_name from public.pharmacies; returns a row. Reload Settings: it should save pharmacy-wide, and the owner can discard any old device draft.

2.  **Confirm password rotation.** The owner password was once shared in a chat, and the Academy test accounts use a weak shared password. Reset them in Authentication → Users (§3, step 5). This can't be checked from outside.

3.  ~~Disable public sign-ups~~ **Done** (verified 2026-12-19).

4.  **Leaked-password protection** was skipped because it's a paid (Pro) feature. This is a decision, not a hole.

5.  **MFA for staff** belongs to the hardening step.

6.  **DPIA review due 2026-12-19.** Also still open: the legal entity name on the sign-off, appointing a DPO before real patient data, confirming 10-year retention against Jordanian pharmacy law, and deciding whether the clinical safety module counts as a regulated medical device (clinical decision support).

7.  ~~Single-file export tooling missing~~ **Fixed 2026-12-19.** The script that builds Therapion-app.html is now committed as tools/export-single-file.mjs. It was verified to reproduce the committed file byte-for-byte.

8.  **Single-pharmacy assumption.** The schema is multi-tenant (pharmacy_id everywhere), but db.js assumes the signed-in user's first staff row. Revisit when multi-branch arrives.

------------------------------------------------------------------------

# 10. Plans — the roadmap the founder chose

The original roadmap numbers phases 0–6. Phases 0–3 are **done** (Git, React app, Supabase backend, data wiring, all verified live). The founder then **re-ordered** what remains:

> **features & edits → real operating data → harden → deploy → real AI (last)**

When anyone says "Phase 4" in this project, they mean **AI, and it comes at the end**.

**Now: Act 2, feature waves (one at a time).** Shipped: top navigation bar, Wave 1 (dashboard stations, nav order, Sourcing split out of Inventory, new routes), Wave 2 item 1 (Settings). The founder hadn't yet picked the next item. Candidates waiting as stubs:

- **Ph Mall / Marketplace:** products list, market search, special / exclusive / flash offers, selling surplus stock.

- **Purchase Requests → Purchase Orders:** create PRs, convert PRs to POs (needs PO tables).

- **Ph Business:** no spec yet. Ask the founder.

- **Multi-branch management:** flagged in Settings as its own later wave.

- Optional polish: KPI drill-down modals, a notification panel.

**Competitor reference for the marketplace waves:** Aumet "Pulse" combines pharmacy software, a marketplace with **pharmacy-to-pharmacy surplus and near-expiry resale**, live distributor offer comparison, and AI demand forecasting. Therapion's expiry-watch data is a natural feed for a surplus-resale feature.

**Step 2: real operating data.** Real staff accounts, salaries, inventory counts. **No real patient data until step 3 is done.**

**Step 3: harden for production** (gate before real patients). Staff MFA, password policy, DPIA open items (§9.6), an incident/breach plan, backups (free-tier backups are limited, so upgrading is a decision before real data), signed data-processing agreements with vendors, a security pass over anything added since migration 0015, sign-in rate limits, and ideally an external penetration test.

**Step 4: deploy.** Host app/ on Vercel, Netlify, or Cloudflare Pages (all free to start, deploy on every push). Build npm run build --prefix app, output app/dist, set the two env vars in the host, add an SPA fallback (all routes → index.html), and add the domain under Supabase Auth → URL Configuration. Use preview deployments as staging. Add basic monitoring.

**Phase 4: real AI (last).** The founder's wishlist: AI drug scheduling; AI QA auditing, expiry watch, and activity; POS Rx-AI checking every item; Academy Case Generator and Encyclopedia on a real LLM. The architecture is already decided: a **Supabase Edge Function as an AI proxy**, with the API key server-side only, patient identifiers scrubbed server-side before any prompt, a signed AI-vendor data agreement, and AI calls logged to the audit log. Features must fall back gracefully if the AI is down.

------------------------------------------------------------------------

# 11. Decision log

| **Date** | **Decision** | **Why** |
|----|----|----|
| 2026-06-13 | Started as a single-file HTML prototype | Fast product iteration before engineering |
| 2026-06-19 | Build to the **GDPR** bar | Strictest standard ≈ ready for Jordan PDPL and other markets |
| 2026-06-19 | Legal basis: health data under GDPR Art. 9(2)(h); contract/legal obligation 6(1)(b)/(c); marketing only with consent 6(1)(a) | A pharmacy provides health care; marketing needs separate consent |
| 2026-06-19 | Retention: patient records ≥10 years from last dispense, loyalty 24 months, staff logs 12 months | Pharmacy record-keeping (to confirm against national law) |
| 2026-06-19 | Privacy-by-design features: Art. 13 consent gate, export, cascade erasure, AI identifier scrub | Rights built in before any backend |
| 2026-06-19 | Stack: React + Vite, Supabase, serverless AI proxy, Vercel/Netlify | Beginner-friendly, low-ops, EU region, free tiers |
| 2026-06-21 | First market **Jordan/MENA**, hosted **EU Frankfurt** | Matches JOD pricing; PDPL mirrors GDPR; EU data residency |
| 2026-06-21 | Backend delivered as migration files; the founder applies them | Founder keeps control of credentials |
| 2026-06-26 | **RLS = the role matrix**; real email + password auth; role comes from the database | Security enforced server-side, not in the browser |
| 2026-06-27 | Exams graded server-side; nav gating read from the database | No answer-key leaks; one source of truth |
| 2026-06-27 | Re-ordered roadmap: features → data → harden → deploy → **AI last** | Product first; AI only on a hardened, deployed base |
| 2026-07-02 | Atomic POS dispense with server-side prices (complete_sale) | Stock never drifts; the client can't set prices |
| 2026-07-02 | Encyclopedia cases never include patient names | Privacy |
| 2026-07-02 | Removed decorative header search and bell | No fake UI |
| 2026-07-02 | Leaked-password protection skipped | Pro-only feature; free tier |
| 2026-07-02 | Keep the GitHub repo **private** until launch | The public key is in the bundle; limits probing |
| 2026-07-02 | Sidebar replaced by a **top navigation bar** with a glowing emblem | Founder's design preference |
| 2026-07-03 | Dashboard as numbered **stations**; Dashboard first and Settings last in nav | Founder's design |
| 2026-07-03 | **Sourcing** (Suppliers & PO) moved out of Inventory | Clearer modules |
| 2026-07-03 | Unbuilt features are **honest stubs** | Never show fake data as live |
| 2026-07-03 | AI QA Audit = one station with three bounded, colour-coded panels | Legibility |
| 2026-07-10 | Aumet is the competitor reference | Same market and feature space |
| 2026-07-12 | AGENTS.md = shared rules for all AI agents (Claude + Codex) | Several agents work on one repo |
| 2026-07-15 | Supply-chain Gantt planner kept **out** of this repo | It's a separate product (Therapion-P) |
| 2026-07-24 | Settings extends the existing pharmacies row (no new table); owner-only writes; device-draft fallback until 0016 | Reuses the existing security; works before the migration lands |
| 2026-08-26 | Supply-chain ERP design material moved to the Therapion-P repo | Repository separation |

**Design taste to preserve:** dark theme by default (light available), Orbitron + Chakra Petch fonts, brand gradients, glowing emblem, numbered stations, clearly bounded colour-coded panels.

------------------------------------------------------------------------

# 12. How work is done here (summary of AGENTS.md)

1.  **Start of every session:** git pull, read the RESUME block at the top of PROGRESS.md.

2.  **Small changes in the existing style.** No new dependencies or refactors unless asked.

3.  **Verify in a browser before calling anything done**, or say plainly "build-verified only."

4.  **After every step:** commit, push, add a dated PROGRESS.md entry and move the RESUME pointer, and regenerate Therapion-app.html if app code changed (npm run build --prefix app, then node tools/export-single-file.mjs).

5.  **New database changes** go in the next numbered migration (**next = 0017**; check the folder first). The app must keep working until the migration is applied.

6.  **Several agents share the repo:** pull first, push before stopping, never overwrite someone's uncommitted work, never force-push, one task per agent.

7.  **Don't start real AI** until steps 2–4 are done.

------------------------------------------------------------------------

# 13. Lessons learned (bugs so far lived at the seams)

1.  **Supabase doesn't auto-grant tables created with raw SQL** → "permission denied" before RLS even ran. Fixed by migration 0011. Always add explicit grants.

2.  **A pinned search_path hid digest()** (pgcrypto lives in Supabase's extensions schema) → the hash-chain trigger broke inside complete_sale. Fixed by 0014. Pin public, extensions.

3.  **Browser store vs server truth:** inventory showed stale stock after a sale while the database was correct. Fixed by refetching on mount and after dispense.

4.  **Linking a login to a staff row** with an email sub-select can silently insert user_id = NULL → "no record linked" at login. Always check the link row afterwards.

5.  Windows PowerShell 5.1 corrupts non-ASCII characters in scripts. Edit source files with UTF-8-safe tools.

6.  The live database holds real, immutable verification rows (test sales, audit entries). That's expected. Don't try to delete them.

------------------------------------------------------------------------

# 14. Related but separate: Therapion-P

The founder also has a **supply-chain planning / Gantt / ERP tool** called **Therapion-P** ("Gantt 2"). It has its **own repository and its own live deployment**, and shares nothing with this app's code or database. Don't add its work here. Ask the founder if you're taking that over too.

------------------------------------------------------------------------

# 15. The handoff package: native handoff files

Everything you need travels in the GitHub repository. These are the native handoff files and what each is for.

| **File** | **Purpose** | **Read it when** |
|----|----|----|
| HANDOFF.md | **This document**, the human handoff (canonical copy) | First |
| AGENTS.md | **The native agent handoff**: rules + current state for any AI coding agent. Claude Code and OpenAI Codex load it automatically | Before you or an agent changes anything |
| PROGRESS.md | Dated log of every change and decision. The RESUME block at the top is the live status | At the start of every work session |
| README.md | Entry point. Points to the three files above | When opening the repo |
| CODE-REVIEW.md, SECURITY-REVIEW.md | Review findings and the security model | Before database or security work |
| compliance/Therapion-DPIA.md, compliance/Therapion-Notes.md | Privacy assessment and plain-language compliance notes | Before any real patient data |
| supabase/README.md | Backend setup and linking logins to staff records | When managing users or the database |
| Therapion-Architecture-Roadmap.md | Original phase plan (re-ordered, see §10) | For background |
| Therapion-Handoff.docx + the founder's Claude Docs copy | Shareable copies of this handoff | When reading outside GitHub |

**Keep them in sync.** When status changes, always update PROGRESS.md, update the state lines in AGENTS.md, and update HANDOFF.md if it changes what a newcomer needs to know.

# 16. Connectors, services and tools used

| **Name** | **Kind** | **What it was used for** | **How you get access** |
|----|----|----|----|
| **GitHub** | Service | Private repo realvlt2000-code/Therapion. Every change is committed and pushed here | Repository transfer (§3, step 3) |
| **Supabase** | Service | The live backend: Postgres, Auth, RLS, server functions. Used through its web dashboard and the app's @supabase/supabase-js client. No Supabase connector (MCP) was used | Project transfer (§3, step 2) |
| **Claude Code** (Claude desktop app) | AI agent | Built most of the app across six sessions (§17). Code and security reviews by Claude Fable 5; this handoff by Claude Opus 5.5 | Your own Claude account. It reads AGENTS.md |
| **OpenAI Codex** | AI agent | Shipped Settings + migration 0016 (2026-07-24), synced AGENTS.md, moved Therapion-P files out (2026-08-26) | Your own account. It reads AGENTS.md |
| **Claude Preview / built-in browser** | Claude connector | Ran the dev server and verified every feature in a real browser (.claude/launch.json). Also used to review aumet.com | Built into the Claude desktop app |
| **Claude in Chrome** | Claude connector | Connected during a session, but not needed for project work | Optional |
| **Claude Docs** | Claude connector | The shareable copy of this handoff | The founder shares it from the doc's Share button |
| **Claude skills** | Claude feature | gdpr-dsgvo-expert + quality-manager-qms-iso13485 for the DPIA and compliance scoping (2026-06-19); the docs skill for this handoff | Install on your machine if needed |
| **Claude memory** | Claude feature | The founder's machine-local project notes. Their content is mirrored in AGENTS.md and this file | Doesn't transfer (§18) |
| **Anthropic API** | Service (planned) | Phase 4 AI only. Not connected; no key exists | Later |
| **Vercel / Netlify / Cloudflare Pages** | Service (planned) | Step 4 deployment. Not set up yet | Later |

**Local tools:** Node.js + npm, Vite, ESLint, Git. Older tools: Python http.server (old prototype preview), PowerShell edit scripts (old prototype), and a pg-query SQL parser that validated the migrations before the live database existed.

**Not used for this project:** other connectors on the founder's account (Figma, Canva, Lovable, Zapier, Postman, Microsoft 365, Gmail, Google Drive/Calendar, Blender and others) played no part in Therapion RX/Academy.

# 17. Work history

| **When** | **Where** | **What was done** |
|----|----|----|
| 2026-06-13 → 06-19 | Claude session "1- Therapion file review" | Single-file prototype feature batches, privacy features, DPIA, production roadmap |
| 2026-06-20 → 06-21 | "2- Phase 1 Therapion React migration" | Rebuilt every screen as the React app in app/ |
| 2026-06-21 → 06-26 | "3- Phase 2" | Supabase schema, RLS, seeds; applied live and RLS-tested |
| 2026-06-26 → 06-27 | "4- Phase 3 Therapion setup" | Wired every module to the live database; verified as owner, academic, student |
| 2026-06-27 → 07-03 | "5- Intermediate phase between 3 and 4" | Code review, security review, migrations 0013–0015, top navigation, Wave 1 |
| 2026-07-10 → 07-12 | "6 - Intermediate phase…, Act 2" | URL health check, Aumet review, AGENTS.md playbook for all agents |
| 2026-07-24 → 08-26 | OpenAI Codex | Settings + 0016, AGENTS.md sync, repository separation |
| 2026-12-19 | Session 6 (continued) | This handoff, live status checks, export tool, completeness audit |

The full detail is in PROGRESS.md. Separate sessions named "Therapion-P…" and "Pharmacy production Gantt planner" belong to the separate Therapion-P product (§14).

# 18. What doesn't transfer automatically

| **Item** | **Where it lives** | **How you get it** |
|----|----|----|
| Founder's Claude memory | The founder's computer | Already mirrored: status → PROGRESS.md / §2; roadmap and AI wishlist → §10 / AGENTS.md §7; working rules → §12 / AGENTS.md; export recipe → tools/ + AGENTS.md §5; competitor → §10 |
| Chat transcripts | The founder's Claude app | Not transferable. Everything is logged in PROGRESS.md |
| app/.env values | The founder's machine (gitignored) | Your own Supabase dashboard after the transfer (§3, step 4) |
| GitHub repo and Supabase project | The founder's accounts | The ownership transfer (§3, steps 2–3) |
| Passwords | Never written down | Your existing login becomes Owner; reset the old ones (§3, steps 1 and 5) |
| Claude skills | The founder's machine | Install on yours if you need them |

# 19. Glossary

- **RLS (Row-Level Security):** database rules deciding which rows each user may read or write.

- **RPC:** a server-side database function the app calls, e.g. complete_sale.

- **Migration:** a numbered SQL file that changes the database schema, applied once, in order.

- **Anon / publishable key:** the public key in the app. Safe because RLS protects the data.

- **FEFO:** First-Expiry-First-Out stock rotation. **GDSP:** Good Distribution & Storage Practice.

- **DDI / FDI:** drug–drug / food–drug interaction.

- **DPIA:** Data Protection Impact Assessment. **DPO:** Data Protection Officer. **PDPL:** Jordan's Personal Data Protection Law.

- **Wave:** one founder-specified batch of features, built and verified before the next.

- **Stub:** a visible, clickable placeholder for a future feature that says so honestly.
