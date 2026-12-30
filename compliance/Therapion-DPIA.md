# Data Protection Impact Assessment (DPIA)

## Project: Therapion RX - Pharmacy Management & Clinical Safety Platform

| Field | Value |
|-------|-------|
| Version | 1.0 |
| Date | 2026-06-19 |
| Controller | Therapion, owned by Anas Nweiran and his co-founder (no company registered yet) |
| DPO Contact | [DPO to be appointed before production launch] |
| Facts updated | 2026-12-23: sections 5, 6, 8, 10, 11 and 12 brought in line with the current app. The decisions and their 2026-06-19 dates are unchanged. Not yet signed. |

---

## 1. DPIA Threshold Assessment

**Result: DPIA is mandatory**

Risk Score: 19/100

### Triggered Criteria

- **Data concerning vulnerable data subjects** (WP29 Guidelines)
- **Processing of sensitive data or highly personal data** (WP29 Guidelines)
- **Transfer of data outside the EU/EEA** (GDPR Chapter V)

---

## 2. Description of Processing

### Purpose of Processing

Pharmacy point-of-sale dispensing with real-time clinical safety screening (drug-drug and food-drug interaction checks, allergy and pregnancy contraindication blocking, dose/frequency scheduling), patient medication profiles, CRM/loyalty, inventory/procurement, staff operations, and AI-assisted clinical education (case generator, encyclopedia).

### Purposes

- Safe medication dispensing and clinical decision support (interaction, allergy, pregnancy, expiry checks)
- Maintaining patient medication records and adherence/dosing plans
- Pharmacy operations: POS, inventory, sales, CRM and loyalty
- Quality assurance, audit trail and regulatory record-keeping
- Clinical education via AI (case generation, drug encyclopedia)

### Legal Basis

**Confirmed operating basis** (controller decision 2026-06-19, to be ratified by data-protection counsel): Art. 6(1)(b) contract + Art. 6(1)(c) legal obligation (pharmacy record-keeping); special-category health data under **Art. 9(2)(h)** (provision of health care by professionals bound by secrecy). Marketing/loyalty data is processed only under **Art. 6(1)(a) consent**, withdrawable at any time.

**Justification**: A pharmacy provides health care; medication, allergy, pregnancy and chronic-condition data are necessary for safe dispensing and are processed by/under licensed professionals subject to professional secrecy. Statutory pharmacy record-keeping creates a legal obligation. Marketing/loyalty processing requires separate consent under Art. 6(1)(a).


---

## 3. Data Subjects

| Aspect | Details |
|--------|---------|
| Categories | Pharmacy patients and walk-in customers, Pharmacy staff (sign-in logs, roles, payroll) |
| Estimated Number | Scalable SaaS: hundreds to thousands of patients per pharmacy site, growing across multiple sites/countries |
| Vulnerable Groups | Yes - Pregnant and lactating patients (pregnancy status processed for contraindication checks), pediatric patients (weight-based dosing), chronically ill and elderly patients. |

---

## 4. Personal Data Processed

### Data Categories

- Full name
- Age
- Sex
- Phone number
- Insurer
- Loyalty tier and points
- Purchase/dispensing history
- Staff names and sign-in timestamps

### Special Category Data (Art. 9)

- **Medications dispensed (health data)** - Requires Art. 9(2) exception
- **Allergies** - Requires Art. 9(2) exception
- **Chronic conditions/diagnoses** - Requires Art. 9(2) exception
- **Pregnancy and lactation status** - Requires Art. 9(2) exception

### Data Source

Collected directly from the patient by the pharmacist at point of sale (incl. a 'new patient' intake form); some data derived from prescriptions and insurer records.

### Retention Period

**Defined (controller decision 2026-06-19):**
- **Patient medication & dispensing records:** retained for a minimum of **10 years** from the last dispensing event, or longer where national pharmacy / medical-record law requires. *(Exact minimum to be confirmed against the pharmacy law of each operating country — e.g., Jordan PDPL + national pharmacy regulations.)*
- **Loyalty / marketing data:** deleted on consent withdrawal, or after **24 months** of customer inactivity, whichever is sooner.
- **Staff sign-in / activity logs:** retained **12 months** then purged.
- **Erasure on request** (Art. 17) honoured within one month, subject to the legal-obligation exception above for records the pharmacy is required to keep.

---

## 5. Processing Operations

| Operation | Details |
|-----------|---------|
| Collection Method | Manual entry by pharmacist at the point of sale and a new-patient intake form. |
| Storage Location | Supabase (managed PostgreSQL) in Frankfurt, EU, with the provider's standard encryption at rest and in transit. The June 2026 prototype stored data only in the browser; that is no longer the case. Production hardening (backups, provider DPA) is still open. |
| Access Controls | Supabase Auth sign-in (email + password); public sign-ups disabled. Postgres Row-Level Security enforces the 7-role permission matrix (owner, pharmacist, assistant, accountant, storekeeper, delivery, auditor) on the server; anonymous access is refused (re-checked 2026-12-23 for patients, staff, sales, audit log and pharmacies). Still open: MFA and a password policy. The Academy test accounts use a simple shared password. |
| Automated Decisions | Yes |
| Profiling | Yes |

---

## 6. Data Recipients

### Internal Recipients

- Pharmacy staff on a role/need-to-know basis via the permission matrix

### External Processors

- AI provider (Anthropic API) for clinical-education features: **planned, not connected**. The current app makes no AI calls; real AI is the last roadmap phase. When added, only drug/condition text may be sent, never identifiable patient data.
- Health insurers (claims/coverage)
- Suppliers (procurement - no patient data)

### Third Country Transfers

**Warning**: Transfers require Chapter V safeguards

- United States (Anthropic API endpoint) - relevant ONLY if patient data is ever included in AI prompts; would require Art. 46 safeguards (SCCs) or a backend proxy that strips identifiers

---

## 7. Risk Assessment

### Risk 1: Risk of unauthorized access to personal data

| Aspect | Assessment |
|--------|------------|
| Impact | HIGH |
| Likelihood | MEDIUM |
| Residual Risk | LOW |

**Recommended Mitigations:**

- Implement access controls and authentication
- Use encryption for data at rest and in transit
- Maintain audit logs of access
- Implement least privilege principle

### Risk 2: Risk of data breach or unauthorized disclosure

| Aspect | Assessment |
|--------|------------|
| Impact | HIGH |
| Likelihood | MEDIUM |
| Residual Risk | MEDIUM |

**Recommended Mitigations:**

- Implement intrusion detection systems
- Establish incident response procedures
- Regular security assessments
- Employee security training

### Risk 3: Risk from third-party processors

| Aspect | Assessment |
|--------|------------|
| Impact | HIGH |
| Likelihood | MEDIUM |
| Residual Risk | MEDIUM |

**Recommended Mitigations:**

- Due diligence on processors
- Data Processing Agreements
- Regular processor audits
- Clear processor instructions

### Risk 4: Risk of failing to fulfill data subject rights

| Aspect | Assessment |
|--------|------------|
| Impact | HIGH |
| Likelihood | LOW |
| Residual Risk | LOW |

**Recommended Mitigations:**

- Implement subject access request process
- Technical capability for data portability
- Deletion/erasure procedures
- Staff training on rights requests

### Risk 5: Risk of unfair automated decisions affecting individuals

| Aspect | Assessment |
|--------|------------|
| Impact | HIGH |
| Likelihood | MEDIUM |
| Residual Risk | MEDIUM |

**Recommended Mitigations:**

- Human review of automated decisions
- Transparency about logic involved
- Right to contest decisions
- Regular algorithm audits

---

## 8. Necessity and Proportionality

### Assessment Questions

1. **Is the processing necessary for the stated purpose?**
   - [x] Yes, no less intrusive alternative exists — safe dispensing requires knowing the patient's medications, allergies, pregnancy status and conditions; these cannot be substituted.
   - [x] Alternative considered: *anonymous dispensing was considered and rejected — clinical safety checks (DDI, allergy, pregnancy) are impossible without the linked clinical data.*

2. **Is the data collection proportionate?**
   - [x] Only necessary data is collected — clinical fields are required for safety; **phone is optional for walk-ins**; no national ID or payment-card data is stored.
   - [x] Data minimization applied — new-patient intake captures only the fields used by a safety or operational function.

3. **Are retention periods justified?**
   - [x] Retention period is necessary — set per pharmacy/medical-record law (see Section 4 retention schedule).
   - [x] Deletion procedures in place — patient **export (Art. 15/20)** and **erasure (Art. 17)** are implemented in the app, logged to the audit trail. Erasure deletes the patient row; medications cascade, and CRM/loyalty data sits on the same row. Sales are kept as lawfully retained records, unlinked from the patient. *Known defect (2026-12-23): erasing a patient who already has sales would currently be refused by the database; fix pending as migration 0019.* 

---

## 9. DPO Consultation

| Aspect | Details |
|--------|---------|
| DPO Consulted | [ ] Yes / [x] No — not yet appointed (prototype stage) |
| DPO requirement | **Likely MANDATORY at production scale** under Art. 37(1)(c): large-scale processing of special-category (health) data is a core activity. **A DPO must be appointed before processing real patient data at scale.** |
| DPO Name | *To be appointed* |
| Consultation Date | *Pending appointment* |

---

## 10. Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Project Owner / Controller | Anas Nweiran *(confirm legal name)* | _________________ | ________ |
| Data Protection Officer | *To be appointed before production* | — | — |
| Controller Representative | Therapion (no company registered yet) | _________________ | ________ |

---

## 11. Review Schedule

This DPIA is reviewed:
- [x] Annually
- [x] When processing changes significantly
- [x] Following a data incident
- [x] As required by supervisory authority

**Next Review Date: 2026-12-19** (overdue as of 2026-12-23) (6-month review given prototype-to-production transition; annually thereafter)

---

## 12. Controller Decisions — Finalized 2026-06-19

| # | Decision | Status |
|---|----------|--------|
| 1 | Legal basis = Art. 9(2)(h) health care + 6(1)(b)/(c); marketing under 6(1)(a) consent | ✅ Confirmed (ratify with counsel) |
| 2 | Retention: patient records min. 10 yrs from last dispense; loyalty 24 mo; logs 12 mo | ✅ Set (confirm vs national law) |
| 3 | Data-subject rights: export + erasure live in app | ✅ Built (export + erasure). Known defect 2026-12-23: erasure is refused for a patient who has sales; fix pending (planned migration 0021) |
| 4 | DPO appointment | ⏳ Required before production scale |
| 5 | Encryption + backend + strong auth | ⏳ Partly done: Supabase backend (Frankfurt) with real sign-in and RLS is live; production hardening (MFA, password policy, backups, DPAs) still open |
| 6 | Privacy notice (Art. 13) + AI identifier guard (Chapter V) | Privacy notice: ✅ built (the new-patient save in POS requires it). AI identifier guard: built in the June 2026 prototype, not present in the current app, which makes no AI calls; ⏳ must be rebuilt before real AI is connected |

> **Status: DRAFT FINALIZED for the prototype stage.** This DPIA reflects the controller's documented decisions as of 2026-06-19. It is **not legal advice** and must be reviewed and signed by qualified data-protection counsel / an appointed DPO before Therapion processes real patient data. Open items (4–6) must be closed before production launch.

---

*Generated by DPIA Generator, then completed with controller decisions on 2026-06-19.*
