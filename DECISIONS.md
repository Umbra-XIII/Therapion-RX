# Decisions

Why Therapion works the way it does, for the choices that may be changed later.
Read the entry before changing the feature. When a decision changes, keep the old entry, write the
date it was replaced, and add a new one that links back to it.

---

## 1. Red warnings: Remove, Hold or Continue

**Decided:** 2026-12-28 by Anas Nweiran. **Status:** first version, tried and accepted by Anas on 2026-12-28. Open to change.
**Changed 2026-12-28:** expired stock no longer has **Continue** or the emergency answer (entry 2). The rest stands.
**Full research:** https://claude.ai/artifact/DaRDf6FDKQic7NqaxFNgTE
**Where it lives:** `app/src/screens/rx/RedWarnings.jsx`, `app/src/lib/safety.js`,
`supabase/migrations/0017_red_warning_lock.sql`

### The problem

A red warning (pregnancy, allergy, expired stock, major interaction) used to show on the screen, but
the sale could still go through. A lock alone was not enough either: a pharmacist needs a way to
continue in an emergency, the reason they give has to be true, and a busy counter cannot lose much
time on every sale.

### What we chose

1. The warning appears when the drug is scanned, before payment.
2. The system fills in the facts: the drugs, what the problem can cause, the patient, the
   pharmacist and the time.
3. There are three ways forward:
   - **Remove this drug**: one tap, no typing.
   - **Hold and check**: the sale is saved with the patient's name and the next step, and the next
     patient can be served.
   - **Continue anyway**: only the owner or a pharmacist, who answers one question per warning in
     their own words: "What did you do to make this safe for the patient?"
4. In an emergency the medicine is given now and the answer is written before the shift ends. Until
   then the sale shows as unanswered to that pharmacist and to the owner.
5. The owner sees every red warning, what was done, the answers, the missing answers, and answers
   that are very short or copied.
6. Only red warnings ask for a decision. Lesser warnings are shown and need no click.

### Why

| Choice | Reason | Evidence |
|---|---|---|
| Warn at the scan | Later, the decision has already been made. | [Hayward 2013](https://doi.org/10.1136/amiajnl-2012-001484), [Reese 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6371356/) |
| Keep red rare | Many warnings with little use train people to click past them: a median of 382 per day shift, 1.9% led to action. | [Graafsma 2026](https://doi.org/10.2196/89326), [Paterno 2009](https://doi.org/10.1197/jamia.M2808) |
| Show the facts clearly | A clearer warning was handled faster (56 s against 85 s) with fewer errors (2 against 4), in a simulation. | [Russ 2014](https://doi.org/10.1136/amiajnl-2013-002045) |
| Hold | Most of the time goes on reaching the doctor, not on typing: 12.3 min against 2.6 min for new prescriptions, in a study of one group of interactions. | [Berger 2021](https://doi.org/10.1177/2042098621996098) |
| Own words that someone reads | A visible written reason lowered unnecessary antibiotics by 7 points more than no intervention, and the effect faded within a year of stopping. | [Meeker 2016](https://doi.org/10.1001/jama.2016.0275), [Linder 2017](https://doi.org/10.1001/jama.2017.11152) |
| Always leave a way through | A near-total block was stopped early after 4 patients had delayed treatment. | [Strom 2010](https://doi.org/10.1001/archinternmed.2010.324) (abstract read) |

### What we did not choose

| Option | Why not |
|---|---|
| A ready list of reasons | People pick a false reason because it is quick. Serious cases also differ too much to group. Anas's words: "a crack in the safety of the patient". |
| Talking to an AI, or dictating the answer | Not shown to be faster at the counter. In one test, speech took 224 s against 192 s by keyboard, with more errors ([Hodgson 2018](https://doi.org/10.1055/s-0038-1649509)). |
| A block with no way through | It can delay a treatment the patient needs. |
| Always answering first, even in an emergency | The patient would wait for typing. |
| A required reason nobody reads | At six US centres, 53% of required responses to critical warnings were "no reason provided" ([Grizzle 2007](https://pubmed.ncbi.nlm.nih.gov/17927462/), abstract read). |

### What we do not know

- No study tested this exact design. **Hold** and **answer later** are our own ideas, built from the
  findings above.
- Most studies come from hospitals and clinics outside Jordan.
- Warnings like these have not been shown to reduce patient harm
  ([Holbrook 2025](https://doi.org/10.1093/jamia/ocaf139)).

### When to change it

The app saves the seconds from warning to decision, and what was chosen. Look again if:

| We see | Then consider |
|---|---|
| Most warnings end in **Continue** | The red list is too wide. Make fewer things red. |
| Decisions take so long that queues grow | A shorter screen, or testing dictation again. |
| Many short or copied answers | A better question, or the owner discussing answers with the team. |
| Held sales forgotten at closing | A reminder before closing. |
| Emergency answers still missing after the shift | A limit on answering later. |
| The medical AI with official sources is ready | Show up to two safer options with the warning: in an online trial of 402 doctors, two or more alternatives moved 62% off the original plan, against 44% with one ([Altinger 2025](https://doi.org/10.1001/jamanetworkopen.2025.42949)). |

---

## 2. Stock per batch, and no sale of expired medicine

**Decided:** 2026-12-28 by Anas Nweiran. **Status:** Anas tried the first version in a trial file on 2026-12-28 and accepted it.
**Where it lives:** `supabase/migrations/0018_stock_batches.sql`, `app/src/lib/batches.js`,
`app/src/screens/rx/Inventory.jsx`, `app/src/screens/rx/POS.jsx`

### The problem

Each drug had one batch number and one expiry date. A new delivery was added to the same number and
kept the old expiry, so fresh boxes looked expired, or old boxes looked fresh. Writing off expired
stock removed nothing from the numbers. The owner or a pharmacist could still continue a sale of
expired medicine.

### What we chose

1. Everything about stock is linked to the batch number. Each batch has its own line under its drug:
   expiry, shelf, warehouse and quarantine quantities, supplier and receiving date.
2. Receiving needs a batch number and an expiry date. A new number adds a new line. A known number
   adds to its line; if the expiry typed is different, nothing is saved and the app asks to check the pack.
3. The batch that expires first is dispatched and sold first (FEFO: first expiry, first out). The
   screen shows which batch to take. The sale keeps the batch and expiry of every unit sold.
4. An expired batch cannot be sold or dispatched by anyone, also not in an emergency. If an in-date
   batch is on the shelf, that one is sold and there is no warning.
5. Writing off an expired batch takes it out of the shelf, warehouse and quarantine numbers. It asks
   once more before it does, because it cannot be undone.
6. Stock numbers change only through receiving, dispatch, sale and write-off, so each change is logged.

### Why

| Choice | Reason |
|---|---|
| No sale of expired medicine, no emergency option | Jordan's Drug and Pharmacy Law No. 12 of 2013, Art. 33(b): the responsible pharmacist may not deal in expired medicine. No emergency exception was found in the text. Read on jordanianlaw.com and jordan-lawyer.com; the government copy could not be opened, so a lawyer should confirm it. |
| Batches and the block in one change | With one expiry per drug, the block would also have stopped fresh boxes. |
| Expiry typed at receiving | It is the only moment when someone holds the delivery and its papers. |
| Same batch, different expiry is refused | One of the two dates is a typing mistake, and the wrong one could let expired stock be sold. |

### What we did not choose

| Option | Why not |
|---|---|
| An emergency option for expired medicine | See the law above. |
| One drug line that shows the newest expiry | It hides the older boxes, which are the ones that need attention. |
| Asking for the batch at every sale | It takes time at the counter. The app proposes the first to expire. |

### What we do not know

- The app assumes the counter takes the batch shown on the screen. If someone takes another box, the
  record is wrong. Reading the batch from the code on the pack would solve it.
- Expiry is kept as month and year, and counts as good until the end of that month. A pack that
  prints an exact day is not covered.
- A wrong batch number or expiry cannot be corrected in the app yet.
- Profit still uses one cost per drug, not the price paid for each batch.

### When to change it

| We see | Then consider |
|---|---|
| Counted stock per batch differs from the app | Scanning the batch at the sale. |
| Typing mistakes at receiving | A correction step, limited to the owner or a pharmacist and logged. |
| Purchase prices differ a lot between deliveries | Keeping the cost per batch. |
