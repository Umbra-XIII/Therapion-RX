# Decisions

Why Therapion works the way it does, for the choices that may be changed later.
Read the entry before changing the feature. When a decision changes, keep the old entry, write the
date it was replaced, and add a new one that links back to it.

**Flagged for review:**
- Entry 4, penicillins and cephalosporins. It follows foreign guidelines, because no Jordanian one was found.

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

---

## 3. Allergies from a list, asked at every sale

**Asked for:** 2026-12-28 by Anas Nweiran. **Status:** Anas tried the first version in a trial file on 2026-12-28 and accepted it.
**Where it lives:** `supabase/migrations/0019_allergies.sql`, `app/src/lib/allergies.js`,
`app/src/screens/rx/Allergies.jsx`

### The problem

Allergies were typed freely, so a spelling mistake such as "penicillens" switched the warning off
without anyone noticing. A sale without a profile (every walk-in, and every sale by delivery staff,
who cannot see profiles) was never checked. A profile with no allergies said "No known allergies"
even when nobody had asked.

### What we chose

1. Allergies are chosen from a list: eight drug groups, and every ingredient in the pharmacy's own
   catalog. Searching a brand finds its ingredient. A misspelled word gets "Did you mean".
2. Something that is not on the list, such as latex, can be written down. The app says at every sale
   that it cannot check it. The same notice shows for old misspelled entries, with a one-tap correction.
3. Every sale without a known answer asks one question, with three answers: **No known allergies**,
   **Yes, choose**, or **Could not ask**. The sale cannot finish without one. With a profile, the
   answer is saved there and is not asked again.
4. An allergy to one medicine warns for the whole group: amoxicillin warns for every penicillin.
5. The server repeats the check, keeps the answer on the sale, and logs every change to a profile.

### Why

| Choice | Reason |
|---|---|
| Three answers | The British guideline on drug allergy uses the same three: drug allergy, none known, unable to ascertain. It also says to check the status with the person before dispensing ([NICE CG183](https://www.nice.org.uk/guidance/cg183/chapter/Recommendations)). |
| "Could not ask" is allowed | The buyer is not always the patient. Without it, people would tap "No known allergies" to finish the sale, and the record would be false. |
| The whole group | The product information says so for [penicillins](https://www.medicines.org.uk/emc/product/281/smpc), [cephalosporins](https://www.medicines.org.uk/emc/product/426/smpc), [macrolides](https://www.medicines.org.uk/emc/product/7085/smpc), [quinolones](https://www.medicines.org.uk/emc/product/7257/smpc), [tetracyclines](https://www.medicines.org.uk/emc/product/13082/smpc), [NSAIDs and aspirin](https://www.medicines.org.uk/emc/product/14364/smpc), [sulfonamide antibiotics](https://www.medicines.org.uk/emc/product/6999/smpc) and [ACE inhibitors](https://www.medicines.org.uk/emc/product/10807/smpc). |

### What we did not choose

| Option | Why not |
|---|---|
| Free typing with spelling correction only | One missed correction and the warning is off again. |
| Asking only for some medicines | Someone has to decide which ones, and that list can be wrong. |
| Showing profiles to delivery staff | They do not need the health data. They get the question instead. |
| A long hand-made list of allergy rules | Drug knowledge will come from the medical AI with official sources. |

### What we do not know

- The sources are British. The Jordanian product information was not compared.
- One extra tap for each walk-in has not been timed at a real counter.
- How bad the reaction was is recorded only when a penicillin allergy meets a cephalosporin, or the
  reverse (entry 4).

### When to change it

| We see | Then consider |
|---|---|
| Many sales with "Could not ask" | The question comes at the wrong moment, or takes too long. |
| Many allergies the app cannot check | Adding them to the list. |
| The medical AI with official sources is ready | It takes over the matching. The list and the question stay. |

---

## 4. Penicillins and cephalosporins: one question about the last reaction

**Asked for:** 2026-12-28 by Anas Nweiran ("we follow the guidelines"). **Status:** tried and accepted by Anas on 2026-12-29 for now. **Flagged for review.**
**Why it is flagged:** the rule comes from American, Irish, Scottish and Dutch guidelines and British
product information. They differ about severe reactions, and we found no Jordanian guideline. Anas
wants the rule to follow what Jordan adopts, so it may change.
**To clear the flag:** find out which guideline Jordan uses for this (Jordan Food and Drug Administration,
Ministry of Health, and the Jordanian product information of each medicine), compare it with the table
under "Why", and change or confirm the rule with Anas.
**Where it lives:** `supabase/migrations/0020_cross_allergy.sql`, `app/src/lib/allergies.js`,
`app/src/lib/safety.js`, `app/src/screens/rx/Allergies.jsx`

### The problem

A person allergic to penicillins can also react to a cephalosporin, and the reverse. The guidelines
decide by how bad the last reaction was. Patients usually cannot say whether a reaction was
"severe", and a question at every sale costs time (Anas, 2026-12-28).

### What we chose

1. No extra question at a normal sale. The question appears only inside the red warning, when a
   penicillin allergy meets a cephalosporin or the reverse.
2. It asks what happened, not how severe it was: swelling of the face or throat, trouble breathing,
   fainting, itchy bumps within a few hours, blisters or peeling skin, or urgent treatment.
3. **Yes** or **Doesn't know**: the warning stays red, with Remove, Hold and Continue (entry 1).
   **No, none of these**: a yellow note, and the sale can finish.
4. The answer is kept with the allergy, for example "Penicillins (mild reaction)", in the profile or on
   the sale, so a person with a profile is asked once. "Doesn't know" is not kept.
5. A medicine of the same group stays red whatever the answer: amoxicillin after a mild reaction to
   penicillin is still a red warning.

### Why

| The last reaction | What the sources say about the other group |
|---|---|
| Mild | It can be given: [American guideline 2022](https://health.ucdavis.edu/media-resources/antibiotic-stewardship/documents/pdfs/guidelines/drug-allergy-aaaai-2022.pdf), [Irish health service](https://www.hse.ie/eng/services/list/2/gp/antibiotic-prescribing/safe-prescribing/penicillin-and-cephalosporin-allergy.html). |
| Severe and immediate | They differ. Avoid it: the Irish guideline, the [Scottish guideline 2024](https://rightdecisions.scot.nhs.uk/media/a5afdqri/guidance-on-antibiotic-choice-in-penicillin-allergy-atdc-approved-march-2024.pdf) and the product information of [Augmentin](https://www.medicines.org.uk/emc/product/281/smpc) and [cefuroxime](https://www.medicines.org.uk/emc/product/426/smpc). Cephalosporins with a different side chain are allowed: the American and [Dutch](https://scholarlypublications.universiteitleiden.nl/access/item%3A3715964/view) guidelines. We follow the stricter ones. |
| Severe skin or organ reaction | Avoid both groups: the Irish and Dutch guidelines. |

The signs come mostly from the Irish guideline. "Urgent treatment", and treating "doesn't know" as
serious, are our own additions, on the safe side.

### What we did not choose

| Option | Why not |
|---|---|
| No warning between the two groups | A person with a past serious reaction would get no warning. |
| A red warning every time, no question | It asks for a written answer even after an old mild rash, where the guidelines allow the medicine. |
| Asking "was it severe?" | Patients do not know the word's medical meaning. |
| Asking how bad every allergy was | It costs time at every sale, and only this pair needs it today. |
| Rules by chemical side chain | Two of the guidelines use them, two do not. It needs a drug list that is kept up to date. |

### What we do not know

- No Jordanian guideline on this was found.
- The question has not been timed at a real counter, and no study tested this exact wording.
- Any staff member who can sell can record the answer. The audit trail shows who did.
- Carbapenems and aztreonam are not covered. The Irish guideline includes them after a severe skin or
  organ reaction.

### When to change it

| We see | Then consider |
|---|---|
| Jordan has or adopts a guideline on this | Follow it, and clear the flag. |
| One of the guidelines above is updated | Compare it with the rule again. |
| Most answers are "Doesn't know" | The question does not help; go back to a plain red warning. |
| "None of these" is tapped very fast | Only the pharmacist or owner should record it. |
| The medical AI with official sources is ready | It can use the side chains and the patient's history. |
