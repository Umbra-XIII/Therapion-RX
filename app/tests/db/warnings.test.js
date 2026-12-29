// Red warnings: the database finds them itself, whatever the screen says, and only the
// owner or a pharmacist can continue, with an answer for each one (DECISIONS.md, entries 1, 3 and 4).
import { describe, expect, it } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { allergyCrosses, allergyHits } from '../../src/lib/allergies.js';
import { stockFrom } from '../../src/lib/batches.js';
import { analyze, redWarnings } from '../../src/lib/safety.js';
import { PHARMACY, month, testPharmacy } from './pharmacy.js';

const p = testPharmacy();
const PAIR = 'Major interaction: Brufen ↔ Marevan';
const texts = (r) => (r.warnings || []).map((w) => w.text);

describe('what gives a red warning', () => {
  it.each([
    ['two drugs with a major interaction', { brufen: 1, marevan: 1 }, {}, [PAIR]],
    ['a drug against the medicines taken at home', { brufen: 1 }, { p_patient_id: 'T-WARF' }, [PAIR]],
    ['an allergy in the profile', { augmentin: 1 }, { p_patient_id: 'T-PEN' }, ['Allergy (Penicillins): Augmentin']],
    ['an allergy named at the counter', { klacid: 1 }, { p_allergy_status: 'listed', p_allergies: ['azithromycin'] }, ['Allergy (azithromycin): Klacid']],
    ['a pregnancy', { lipitor: 1 }, { p_patient_id: 'T-PREG' }, ['Pregnancy: Lipitor (Contraindicated (X))']],
  ])('%s', async (_, basket, args, expected) => {
    const r = await p.sell('pharmacist', basket, args);
    expect(r).toMatchObject({ ok: false, blocked: true });
    expect(texts(r)).toEqual(expected);
  });

  it('a smaller interaction does not stop the sale', async () => {
    expect(await p.sell('assistant', { zithromax: 1, marevan: 1 })).toMatchObject({ ok: true });
  });

  it('penicillin allergy and a cephalosporin: warns, except after a mild reaction', async () => {
    await p.rows(`insert into drugs (pharmacy_id, id, brand, generic, klass, type, preg, price, cost, shelf_qty, wh_qty, expiry, batch)
      values ($1, 'zinnat', 'Zinnat', 'Cefuroxime', 'Cephalosporin antibiotic', 'Rx', 'Safe (B)', 5, 3, 20, 0, $2, 'CEF-1')`, [PHARMACY, month(12)]);
    const ask = (allergy) => p.sell('pharmacist', { zinnat: 1 }, { p_allergy_status: 'listed', p_allergies: [allergy] });
    expect(texts(await ask('Penicillins'))).toEqual(['Allergy (Penicillins): Zinnat']);
    expect(texts(await ask('Penicillins (serious reaction)'))).toEqual(['Allergy (Penicillins): Zinnat']);
    expect(await ask('Penicillins (mild reaction)')).toMatchObject({ ok: true });
    expect(texts(await ask('Cephalosporins (mild reaction)'))).toEqual(['Allergy (Cephalosporins): Zinnat']);
  });
});

describe('who can continue', () => {
  const answers = { [PAIR]: { answer: 'Doctor lowered the dose, INR in 3 days', seconds: 20 } };

  it('an assistant or delivery staff cannot, even with an answer', async () => {
    for (const role of ['assistant', 'delivery']) {
      expect(await p.sell(role, { brufen: 1, marevan: 1 }, { p_override: true, p_answers: answers }), role)
        .toMatchObject({ ok: false, msg: expect.stringContaining('Only the owner or a pharmacist') });
    }
    expect(await p.count('sales')).toBe(0);
  });

  it.each([
    ['no answer', { p_override: true }],
    ['a blank answer', { p_override: true, p_answers: { [PAIR]: { answer: '   ' } } }],
    ['an answer to another warning', { p_override: true, p_answers: { 'Something else': { answer: 'ok' } } }],
    ['an answer without continuing', { p_answers: answers }],
  ])('a pharmacist cannot with %s', async (_, args) => {
    expect(await p.sell('pharmacist', { brufen: 1, marevan: 1 }, args)).toMatchObject({ ok: false, blocked: true });
    expect(await p.count('sales')).toBe(0);
  });

  it('every warning needs its own answer', async () => {
    const r = await p.sell('pharmacist', { brufen: 1, marevan: 1 }, { p_patient_id: 'T-PREG', p_override: true, p_answers: answers });
    expect(r.ok).toBe(false);
    expect(texts(r).length).toBeGreaterThan(1);
  });

  it('a pharmacist and the owner can with an answer, and it is kept with the sale', async () => {
    for (const role of ['pharmacist', 'owner']) {
      expect(await p.sell(role, { brufen: 1, marevan: 1 }, { p_override: true, p_answers: answers }), role).toMatchObject({ ok: true });
    }
    const [w] = await p.rows('select * from red_warnings order by staff_name desc');
    expect(w).toMatchObject({ outcome: 'continued', kind: 'interaction', warning: PAIR, answer: answers[PAIR].answer, answered_by: 'Test pharmacist', emergency: false, seconds: 20 });
    expect(w.sale_id).toBeTruthy();
    const [a] = await p.rows("select risk, detail from audit_log where action = 'Override dispense' limit 1");
    expect(a.risk).toBe('crit');
    expect(a.detail).toContain('Doctor lowered the dose');
  });
});

describe('an emergency', () => {
  const sellNow = () => p.sell('pharmacist', { brufen: 1, marevan: 1 }, { p_override: true, p_answers: { [PAIR]: { emergency: true, seconds: 3 } } });
  const due = (user) => p.call(user, 'red_answers_due');

  it('the medicine goes out first, and the answer stays due until it is written', async () => {
    expect(await sellNow()).toMatchObject({ ok: true });
    const [mine] = await due('pharmacist');
    expect(mine.warning).toBe(PAIR);
    expect(await due('owner')).toHaveLength(1);
    expect(await due('pharmacist2')).toEqual([]);
    expect(await due('assistant')).toEqual([]);

    expect(await p.call('pharmacist2', 'answer_red_warning', { p_id: mine.id, p_answer: 'not my sale' })).toMatchObject({ ok: false });
    await expect(p.call('assistant', 'answer_red_warning', { p_id: mine.id, p_answer: 'x' })).rejects.toThrow(/not authorized/);
    expect(await p.call('pharmacist', 'answer_red_warning', { p_id: mine.id, p_answer: '  ' })).toMatchObject({ ok: false });
    expect(await p.call('pharmacist', 'answer_red_warning', { p_id: mine.id, p_answer: 'Called the doctor' })).toMatchObject({ ok: true });
    expect(await p.call('pharmacist', 'answer_red_warning', { p_id: mine.id, p_answer: 'changed later' })).toMatchObject({ ok: false });
    expect(await due('owner')).toEqual([]);
    expect(await p.rows('select answer from red_warnings')).toEqual([{ answer: 'Called the doctor' }]);
  });
});

describe('removing a drug or holding the sale', () => {
  it('a removal is written down only for a drug that caused the warning', async () => {
    const p_items = p.items({ brufen: 1, marevan: 1, panadol: 1 });
    expect(await p.call('assistant', 'record_red_removal', { p_items, p_drug_id: 'panadol' })).toMatchObject({ ok: false });
    expect(await p.call('assistant', 'record_red_removal', { p_items, p_drug_id: 'brufen', p_seconds: 6 })).toMatchObject({ ok: true });
    expect(await p.rows('select outcome, warning, seconds from red_warnings')).toEqual([{ outcome: 'removed', warning: PAIR, seconds: 6 }]);
  });

  it('a held sale keeps the basket, can be updated, and closes once', async () => {
    const hold = (args) => p.call('assistant', 'hold_sale', { p_items: p.items({ brufen: 1, marevan: 1 }), p_label: 'Umm Ali', p_next_step: 'waiting for the doctor', ...args });
    const { id } = await hold();
    expect(await hold({ p_id: id, p_next_step: 'doctor calls at 5' })).toEqual({ ok: true, id });
    const held = await p.as('pharmacist', 'select label, items, warnings, next_step, held_by from held_sales');
    expect(held).toEqual([{ label: 'Umm Ali', items: p.items({ brufen: 1, marevan: 1 }), warnings: [PAIR], next_step: 'doctor calls at 5', held_by: 'Test assistant' }]);
    expect(await p.call('otherOwner', 'close_held_sale', { p_id: id })).toMatchObject({ ok: false });
    expect(await p.call('pharmacist', 'close_held_sale', { p_id: id })).toMatchObject({ ok: true });
    expect(await p.call('pharmacist', 'close_held_sale', { p_id: id })).toMatchObject({ ok: false });
    expect(await p.count('sales')).toBe(0);
  });

  it('an empty basket cannot be held', async () => {
    expect(await p.call('assistant', 'hold_sale', { p_items: [] })).toMatchObject({ ok: false });
  });
});

// The screen warns first and the database checks again. If the two ever disagree, an answer
// written on the screen would not match, or a warning would be missing.
describe('the app and the database agree', () => {
  const NAMES = ['Penicillins', 'penicillin', 'Penicillin (mild reaction)', 'Penicillins (serious reaction)', 'amoxicillin', 'Amoxicillin/Clavulanate', 'NSAIDs and aspirin', 'aspirin', 'Brufen',
    'ibuprofen', 'NSAID', 'Sulfonamides', 'Sulfa', 'sulphonamide', 'morphine sulfate', 'co-trimoxazole', 'Cephalosporins', 'cefixime (mild reaction)', 'Macrolides', 'azithromycin', 'Quinolones',
    'levofloxacin', 'Tetracyclines', 'doxycycline', 'ACE inhibitors', 'enalapril', 'warfarin', 'statin', 'statins', 'Latex', 'penicillens', '  Penicillins ', 's', 'Omeprazole', 'levothyroxine + calcium'];
  const EXTRA = [['Cefuroxime', 'Cephalosporin antibiotic'], ['Cefixime', 'Third generation cephalosporin'], ['Flucloxacillin', 'Penicillin antibiotic'], ['Trimethoprim/Sulfamethoxazole', 'Sulfonamide antibiotic'],
    ['Doxycycline', 'Tetracycline antibiotic'], ['Diclofenac', 'NSAID'], ['Acetylsalicylic acid', 'Antiplatelet'], ['Glibenclamide', 'Sulfonylurea'], ['Ferrous sulfate', 'Iron supplement'], ['Ramipril', 'ACE inhibitor']]
    .map(([generic, klass]) => ({ generic, klass }));

  it('on every allergy with every drug', async () => {
    const different = [];
    for (const name of NAMES) {
      for (const d of [...DRUGS, ...EXTRA]) {
        const [db] = await p.rows('select allergy_hits($1, $2, $3) as hits, allergy_crosses($1, $2, $3) as crosses', [name, d.generic, d.klass]);
        if (db.hits !== allergyHits(name, d) || db.crosses !== allergyCrosses(name, d)) different.push(`${name} + ${d.generic}`);
      }
    }
    expect(different).toEqual([]);
  });

  it('on every pair of drugs, for four patients', async () => {
    const PATIENTS = {
      'T-PLAIN': { pregnant: false, allergies: [], meds: [] },
      'T-PREG': { pregnant: true, allergies: [], meds: [] },
      'T-PEN': { pregnant: false, allergies: ['Penicillins'], meds: [] },
      'T-WARF': { pregnant: false, allergies: [], meds: [{ brand: 'Marevan', generic: 'Warfarin' }] },
    };
    await p.setBatches('losec', [{ batch: 'OLD', expiry: month(-2), shelf: 5 }]);
    const catalog = DRUGS.map((d) => ({ ...d, shelfExpired: d.id === 'losec' ? stockFrom([{ batch: 'OLD', expiry: month(-2), shelfQty: 5, whQty: 0, quarantined: 0 }]).shelfExpired : null }));
    const short = (list, ids) => list.map((w) => `${w.kind} | ${w.text} | ${[...w[ids]].sort()}`).sort();
    let warned = 0;
    for (const [id, patient] of Object.entries(PATIENTS)) {
      for (const a of catalog) {
        for (const b of catalog.filter((x) => x.id >= a.id)) {
          const basket = [...new Set([a, b])].map((drug) => ({ drug, qty: 1 }));
          const [{ found }] = await p.rows('select sale_red_warnings($1, $2, $3::text::jsonb) as found', [PHARMACY, id, JSON.stringify(basket.map((x) => ({ drug_id: x.drug.id, qty: 1 })))]);
          expect(short(redWarnings(analyze(patient, basket)), 'drugIds'), `${id}: ${a.id} + ${b.id}`).toEqual(short(found, 'drug_ids'));
          warned += found.length;
        }
      }
    }
    expect(warned).toBeGreaterThan(100);
  });
});
