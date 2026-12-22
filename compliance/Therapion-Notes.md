# Therapion — My Compliance & Privacy Notes

> **Status (2026-12-19):** these notes date from the single-file prototype era (June 2026).
> The app is now the React app in `app/` on a live Supabase backend in Frankfurt (real auth,
> RLS, append-only audit log). The DPIA's scheduled review is due **2026-12-19**. Current
> status and the open compliance items: the owner's private handover notes (kept outside the repo).

> Plain-language notes on everything we covered (ISO 13485, GDPR, the DPIA, and the privacy
> features we built into the app). Read top to bottom. Add your own notes under any section.
> Last updated: 2026-06-19.

---

## 0. Where everything lives (so I can find it)

| What | File | Read it for |
|------|------|-------------|
| **These notes** | `compliance/Therapion-Notes.md` | the plain-English summary (this file) |
| **The DPIA** (formal privacy document) | `compliance/Therapion-DPIA.md` | the official assessment + my decisions |
| **Full work log** | `PROGRESS.md` (project root) | every change ever made to the app, dated |
| **The app itself** | `Therapion.html` | the actual product |
| **Backups** | `Therapion.html.bak` … `.bak4` | earlier snapshots if I need to roll back |

All of these are plain files in my project folder:
`C:\Users\User\Claude\Projects\Therapion App for pharmacies\`

---

## 1. The big picture — what we did and why

I want Therapion to be a world-class MedTech pharmacy company that can serve people in any
country. The thing that lets a health company operate globally isn't the UI — it's **trustworthy
data handling**. So before scaling, we laid that foundation. The logic we followed:

**Blueprint → Build → Operate.**
1. Figure out which rules apply (scoping).
2. Write the blueprint (the DPIA).
3. Build the privacy features into the app.
4. (Later) Operate it on a secure backend.

Key principle: **build to the strictest standard (GDPR) once, and I'm largely covered worldwide**
(EU, UK, Jordan PDPL, California CCPA, Brazil LGPD all share the same core ideas).

---

## 2. ISO 13485 — notes

- **What it is:** the quality-management standard for companies that **make medical devices**.
- **Does it apply to Therapion?** Mostly **NO**. A pharmacy management app (POS, inventory, CRM,
  sales) is *business software*, not a medical device.
- **The exception:** the **Rx-AI clinical features** (interaction checks, allergy/pregnancy
  blocking, dosing) *could* count as "Clinical Decision Support Software" = a medical device, in
  some countries. **Open question** — needs a formal classification decision (use the
  `mdr-745-specialist` / `fda-consultant-specialist` skills to decide).
- **Bottom line:** ISO 13485 is **not** the main standard for a pharmacy app. It only kicks in
  *if* I decide the clinical module is a regulated device. The right standards for me first are
  **data protection (GDPR/PDPL)** and **information security (ISO 27001)**.

---

## 3. GDPR & the DPIA — notes

- **GDPR** = the EU's data-protection law (the world's strictest, so the best one to aim at).
  Applies if I serve people in the EU. If I'm Jordan-only, **Jordan's PDPL (2023)** applies —
  *same principles, different name.*
- **DPIA (Data Protection Impact Assessment)** = a "think before you build" document that the law
  *requires* for high-risk data projects. It maps what data I touch, the risks, and the controls.
- **My DPIA verdict: MANDATORY.** Triggered by three things:
  1. **Vulnerable people** (pregnant women, children, chronically ill).
  2. **Special-category health data** (medications, allergies, conditions, pregnancy).
  3. A **cross-border path** (the US AI service).

### Decisions I locked in (in the DPIA)
- **Legal basis:** health data runs on **Art. 9(2)(h)** ("providing health care") — a pharmacy's
  natural basis, so I do **not** need separate "explicit consent" for core dispensing data.
  Marketing/loyalty needs **consent (Art. 6(1)(a))**.
- **Retention:** patient records **min. 10 years** from last dispense (confirm vs my country's
  pharmacy law); loyalty **24 months**; staff logs **12 months**.
- **DPO (Data Protection Officer):** likely **mandatory at production scale** — must appoint before
  real patients.
- Still mine to finalize: my **legal entity name** on the sign-off, and **confirming 10 years**
  against local law.

---

## 4. What we BUILT into the app (privacy by design)

Four data-protection rights are now live and tested in Therapion:

| Right (GDPR) | What it does in the app | Where |
|--------------|-------------------------|-------|
| **Be informed (Art. 13)** | A privacy notice on the new-patient form; pharmacist must tick "patient informed" before saving; it's stamped into the record | POS → new patient |
| **Get a copy (Art. 15/20)** | "Export data" button downloads the patient's full record as a file | Patients & CRM → patient → Data Rights |
| **Be erased (Art. 17)** | "Erase patient" (two-step confirm) removes them from the patient list **and** the CRM/loyalty list together | same place |
| **No unsafe transfer (Chapter V)** | Every AI prompt is auto-scrubbed — a patient's name/ID/phone is replaced with "the patient" before anything is sent to the US AI service | automatic, behind the scenes |

Every export/erase is also **logged to the audit trail** (accountability). Verified working,
no errors.

---

## 5. What's LEFT — the production milestone

These **cannot** be done in a single browser file (no secrets, no server, no real security).
They're the "graduate to a real product" layer, needed **before real patient data**:

- **Backend (server + database)** — move data off the browser into controlled, durable storage.
- **Real authentication** — hashed passwords + login tokens + ideally MFA (replace the demo `1`–`7`).
- **Encryption** — in transit (HTTPS) and at rest (database).
- **Processor contracts** — DPAs + SCCs with the AI provider, insurers, hosting.
- **Backups + breach detection + server-side audit logging.**

> Next planned step: a beginner-friendly **production architecture roadmap** (which technologies,
> in what order, and why).

---

## 6. Glossary (quick reference)

- **Special-category data (Art. 9):** the sensitive stuff — health, biometrics, etc. Needs extra
  protection.
- **Art. 9(2)(h):** the "we're providing health care" legal basis a pharmacy can use for health data.
- **Controller:** the company deciding why/how data is used (= Therapion / me).
- **Processor:** an outside service that handles data for me (AI provider, insurer, host).
- **DPO:** Data Protection Officer — the person accountable for privacy. Required at scale.
- **DPA / SCCs:** contracts that legally cover using a processor / sending data abroad.
- **DSAR:** a Data-Subject Access Request — when a person asks for/ to delete their data. 1-month
  deadline.
- **Data minimization:** only collect what I actually need.

---

## 7. The skills I installed (and how to use them)

I installed 16 regulatory/quality skills into `~/.claude/skills/` (manual copy — the `/plugin`
marketplace isn't available in my environment). Most useful for a pharmacy app:
- `gdpr-dsgvo-expert` — privacy reviews, DPIA, data-rights tracking. (Used this one.)
- `quality-manager-qms-iso13485` — ISO 13485 QMS. (Used for scoping.)
- `mdr-745-specialist` / `fda-consultant-specialist` — to decide IF the clinical module is a device.
- `information-security-manager-iso27001`, `soc2-compliance` — security, for later.
- `risk-management-specialist` — ISO 14971 risk file for the clinical safety logic.

To use one: just ask in Claude Code, e.g. *"Use the risk-management-specialist skill to start an
ISO 14971 risk file for the interaction-checker."*

---

## 8. My own notes / decisions to make (fill this in)

- [ ] My legal entity name for the DPIA sign-off: ______________________
- [ ] Confirm 10-year retention against ____________ (country) pharmacy law
- [ ] Decide: is the Rx-AI module a regulated medical device? (use mdr/fda skills)
- [ ] When to appoint a DPO: ______________________
- [ ] (add your own thoughts below)
