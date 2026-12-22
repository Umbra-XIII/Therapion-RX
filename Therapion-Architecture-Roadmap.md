# Therapion — Production Architecture Roadmap

> **Status (2026-12-19):** Phases 0–3 are done. The founder re-ordered the rest:
> feature waves → real operating data → hardening (Phase 5) → deploy (Phase 6) → **AI proxy
> (Phase 4) last**. Details are in the owner's private handover notes (kept outside the repo).

> How to turn the single-file prototype into a real, secure, global-ready product.
> Written for a founder who is still learning to code. Read once top-to-bottom, then use it as a
> checklist. Last updated: 2026-06-19.

---

## The one-sentence version

Keep the Therapion UI as the **frontend**, add a **backend + database + login system** behind it,
host it in the **right region**, and wire them together — in small phases, not all at once.

```
        TODAY (prototype)                         TARGET (production)
  ┌───────────────────────────┐         ┌───────────────┐   HTTPS   ┌──────────────────┐
  │  Therapion.html           │         │  Frontend     │ ───────►  │  Backend API     │
  │  (UI + data + "passwords" │   ==>   │  (the UI)     │ ◄───────  │  (rules, secrets,│
  │   all in the browser)     │         └───────────────┘           │   logging, auth) │
  └───────────────────────────┘                                     └────────┬─────────┘
                                                                              │
                                                          ┌───────────────────┼───────────────────┐
                                                          ▼                    ▼                   ▼
                                                   Encrypted DB         AI proxy (scrub +     Auth service
                                                  (patients, sales,      key + SCCs)          (logins, roles,
                                                   audit — durable)                            MFA)
```

Your prototype already did the **two hardest product jobs**: the user experience and the
privacy-by-design behaviour. Production is the secure plumbing underneath.

---

## Recommended stack (beginner-friendly, low-ops, compliance-friendly)

| Layer | Recommendation | Why this one |
|-------|----------------|--------------|
| **Version control** | **Git + GitHub** | Save/track every change; required for everything else |
| **Frontend** | **React + Vite** (TypeScript optional) | You already built in React — reuse it; Vite is simple + fast |
| **Backend + Database + Auth** | **Supabase** (managed Postgres + Auth + Row-Level Security + Storage) | One service gives you a real DB, real logins, role rules, and file storage — without building a backend from scratch. Open-source, **EU region available** (good for GDPR), encryption built in |
| **AI proxy** | A small **serverless function** (Supabase Edge Function or a Vercel function) | Holds the AI key secretly, runs the identifier-scrub **server-side**, lets you sign SCCs |
| **Hosting (frontend)** | **Vercel** or **Netlify** | Free to start, automatic HTTPS, deploy on every Git push |
| **Secrets** | Provider **environment variables** | API keys never live in the browser |

> Cost note: Supabase, Vercel, and GitHub all have **generous free tiers**. You can build the
> whole thing for ~free until you have real paying pharmacies.

**Golden rule:** never write your own password/crypto code. Use the managed **Auth** service. This
is the #1 place beginners get security wrong.

---

## Compliance decisions baked into the architecture (ties to the DPIA)

- **Data residency:** host the database in the region where your patients are (EU region for GDPR;
  a local/regional host for Jordan). This is a *setup choice*, made once. → closes a transfer risk.
- **Encryption:** HTTPS is automatic on Vercel/Supabase (in transit); managed Postgres is encrypted
  at rest. → DPIA Art. 32.
- **Real auth + roles:** Supabase Auth + Row-Level Security enforces "who sees what" **on the
  server**, where users can't bypass it. → replaces the demo `1`–`7` passwords.
- **AI proxy:** the scrub you already built moves server-side, the key stays secret, and you sign
  **SCCs** with the AI provider. → DPIA Chapter V.
- **If US patients:** you need a **HIPAA-eligible** host + a signed **BAA**. (Decide your first
  market — it changes the host choice.)

---

## The phased roadmap (do them in order)

### Phase 0 — Set up the workshop *(a few days; mostly learning)*
- Install **Git**, create a **GitHub** account, put the project in a repo.
- Pick your **first market** (decides region + which laws bind you).
- *Learn:* Git basics (commit, push), the command line basics.
- ✅ Done when: your code is in GitHub and you can push a change.

### Phase 1 — Turn the prototype into a real frontend project *(1–3 weeks)*
- Create a **React + Vite** project; split `Therapion.html` into proper components/files.
- No real data yet — same UI, just structured as a maintainable codebase.
- *Learn:* how a React project is organised; components, props, state.
- ✅ Done when: the app runs from `npm run dev` and looks like today.

### Phase 2 — Stand up the backend *(the big one; 2–6 weeks)*
- Create a **Supabase** project in your chosen region.
- **Model the data:** tables for `patients`, `drugs`, `sales`, `staff`, `audit_log`, etc.
- Turn on **Auth** (email + password, then add **MFA** for staff).
- Write **Row-Level Security** rules = your role/permission matrix, enforced server-side.
- *Learn:* what a database/table/row is; SQL basics; what "auth token" and "RLS" mean.
- ✅ Done when: you can create a user, log in, and a table only returns rows that user is allowed.

### Phase 3 — Connect frontend to backend *(2–4 weeks)*
- Replace the in-memory demo data (the `Ku` list etc.) with **calls to Supabase**.
- Real persistence: data survives reloads, syncs across devices, real erasure deletes the row.
- *Learn:* how the frontend calls an API and shows the result (async/await, fetch).
- ✅ Done when: adding/erasing a patient changes the real database.

### Phase 4 — AI proxy + secrets *(1 week)*
- Move the AI call into a **serverless function**; put the API key in **secrets**.
- Run the **identifier scrub server-side**; sign the processor agreement/SCCs.
- ✅ Done when: the browser never sees the AI key, and prompts are scrubbed on the server.

### Phase 5 — Security & compliance hardening *(ongoing)*
- Verify encryption, turn on **backups**, add **server-side audit logging**.
- Write a one-page **incident/breach plan**; sign **DPAs/SCCs** with vendors.
- **Appoint a DPO**; get a basic **security review / pen test** before real patients.
- ✅ Done when: the DPIA's "production" open items (4–6) are all closed.

### Phase 6 — Deploy & operate *(ongoing)*
- Deploy frontend to **Vercel** (auto HTTPS, deploy on push).
- Set up **staging vs production** environments; add basic **monitoring/alerts**.
- ✅ Done when: real users hit a live, monitored URL — not a local file.

---

## What to learn, in order (so the phases aren't scary)

1. **Git/GitHub** (save & track code)
2. **JavaScript fundamentals** + **React basics** (you've half-learned this already)
3. **What a database is** + **basic SQL**
4. **Supabase** (their docs + tutorials are beginner-friendly)
5. **Async/await & calling APIs** (frontend ↔ backend)
6. **Deployment** (Vercel)

Each phase teaches the skill you need for it — you don't learn it all up front.

---

## Honest advice

- **You don't have to do it alone.** Phase 2 (backend/auth) is the natural point to either go deep
  on learning *or* bring in a developer for the security-critical parts. Health data is not the
  place to "wing it."
- **You don't need any of this to keep improving the product.** The prototype is perfect for demos,
  pitches, and refining features. Production is the gate before **real patient data** — not before
  customers see Therapion.
- **Sequence over speed.** Each phase produces something working. Don't skip ahead to "encryption"
  before you have a backend to encrypt.

---

## My next decisions (fill in)

- [x] First market / region: **Jordan / MENA — hosted in the EU (Frankfurt, `eu-central-1`)**
      *(decided 2026-06-21; PDPL mirrors GDPR, build to the GDPR bar = global-ready)*
- [ ] Path: learn it myself / bring in a developer at Phase 2 / hybrid: ______________________
      *(open — Phase 2's security-critical parts are the natural place to bring in help)*
- [x] Start date for Phase 0: **done** (repo is live on GitHub)

## Phase 2 progress (started 2026-06-21)

The backend schema + security layer is built in [`supabase/`](supabase/) — see
[`supabase/README.md`](supabase/README.md) to stand it up on your own Supabase project:
- 10 migrations modelling every `data/*.js` table + RLS policies that **are** the
  `data/perms.js` role matrix (enforced server-side).
- Append-only, hash-chained `audit_log` (GDPR Art. 5(2) accountability).
- Seeds generated from the app's real data layer (`seed.sql` reference / `seed_demo.sql` demo).
- **APPLIED + VERIFIED LIVE (2026-06-26):** Frankfurt project created; migrations 0001–0011 + `seed.sql`
  run; owner + pharmacist users created and linked to `staff`; **RLS smoke test passed** (owner sees
  payroll, pharmacist blocked). Two fixes landed during apply: `seed.sql` enum-array cast, and migration
  `0011_grants.sql` (table grants to `authenticated`). **Phase 2 is complete.** ✅ Next: Phase 3.
