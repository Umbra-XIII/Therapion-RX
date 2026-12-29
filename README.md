# Therapion — AI Pharmacy Intelligence

Pharmacy management + clinical-safety platform (**Therapion RX**) with a clinical teaching
academy (**Therapion AI Academy**). First market: Jordan / MENA.
**Status:** React web app on a live Supabase backend (Frankfurt); not yet deployed publicly;
no real patient data. Feature work continues wave by wave; real AI is the last phase.

**Project lead:** Anas Nweiran ([@Umbra-XIII](https://github.com/Umbra-XIII)). Anas makes the
project decisions and leads all current development. Therapion is owned by Anas Nweiran and
his co-founder.

---

## ▶ START HERE

| If you are… | Read |
|---|---|
| **Resuming work** | the RESUME block at the top of [`PROGRESS.md`](PROGRESS.md) (dated log of every change) |
| **An AI coding agent** (Claude, Codex, …) | [`AGENTS.md`](AGENTS.md) — the rules for working on this repo |

> The chats that built this are not stored here — these files ARE the memory.

---

## How to run it

```bash
git clone https://github.com/Umbra-XIII/Therapion-RX.git
cd Therapion-RX
npm install --prefix app
# copy app/.env.example → app/.env and fill in the Supabase URL + publishable key
npm run dev --prefix app      # → http://localhost:5173
npm test --prefix app         # automated tests: no internet, no .env, never the live database
```

Sign in with a real Supabase account linked to a `staff` row (RX) or an `academy_members`
row (Academy) — see [`supabase/README.md`](supabase/README.md). The old demo passwords
(`1`–`7`) belonged to the pre-React prototype and no longer exist.

`Therapion-app.html` is a generated single-file copy of the current app (double-click to open;
still needs internet to log in).

---

## What's built

- **RX:** Dashboard (live "stations"), Point of Sale with a rule-based clinical safety engine
  (drug–drug incl. home meds, food–drug, allergy/pregnancy/expired-stock blocking, audited
  overrides, dosing schedule), Drug Intelligence, Patients & CRM (GDPR export/erasure),
  Inventory & Warehouse (FEFO, dispatch, receiving inspection, quarantine), Sourcing, Sales &
  Analytics, Payroll, Roles & Access (live role matrix), Audit (append-only hash-chained log),
  Settings (six-station guided pharmacy setup). Marketplace (Ph Mall) and Ph Business are stubs.
- **Academy:** Case Generator, Exam Engine (server-side "zero-leak" grading), Encyclopedia,
  My Cases.
- **Security:** Supabase Auth + Postgres Row-Level Security = the role matrix, enforced
  server-side; anonymous access denied on every table.
- **Privacy by design (GDPR / Jordan PDPL):** Art. 13 consent at intake, export (Art. 15/20),
  erasure (Art. 17). See [`compliance/`](compliance/).

---

## Repo map

| Path | What |
|------|------|
| `app/` | the React app (Vite 8 + React 19) |
| `app/tests/` | automated tests: `rules/` (app rules), `db/` (database rules on an in-memory PostgreSQL), `screens/` (real screens on that database) |
| `supabase/` | database migrations (schema + RLS + server functions), seeds, setup guide |
| `PROGRESS.md` | dated change log + live RESUME pointer |
| `AGENTS.md` | rules for AI coding agents |
| `CODE-REVIEW.md` | code review findings (all code items resolved) |
| `Therapion-Architecture-Roadmap.md` | original production roadmap (re-ordered — see HANDOFF §10) |
| `compliance/` | DPIA + plain-language compliance notes |
| `Therapion-app.html` | generated single-file export of the current app |
| `Therapion.html` | the OLD pre-React prototype (reference only) |
| `.claude/` | historical prototype edit scripts + dev-server config |

## Roadmap status

Phases 0–3 ✅ done (Git, React app, Supabase backend, live data wiring). Remaining, in the
owner's chosen order: **feature waves (now)** → real operating data → production hardening →
deploy → **real AI (last)**. The roadmap and its order are in `AGENTS.md` §7.

*Not for real patient data yet — the hardening step must be completed first.*
