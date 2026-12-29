// The checks on the cash screen: what is a red warning, and what is only advice.
import { describe, expect, it } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { analyze, answerFlag, foodFlag, redWarnings } from '../../src/lib/safety.js';

const basket = (...ids) => ids.map((id) => ({ drug: DRUGS.find((d) => d.id === id), qty: 1 }));
const warn = (patient, items, allergies) => redWarnings(analyze(patient, items, allergies)).map((w) => w.text);

describe('red warnings', () => {
  it('a safe basket has none', () => expect(warn(null, basket('panadol', 'losec'))).toEqual([]));
  it('two drugs that list each other give one warning', () => expect(warn(null, basket('marevan', 'brufen'))).toEqual(['Major interaction: Brufen ↔ Marevan']));
  it('the order in the basket does not matter', () => expect(warn(null, basket('brufen', 'marevan'))).toEqual(warn(null, basket('marevan', 'brufen'))));
  it('medicines at home count', () => {
    expect(warn({ meds: [{ brand: 'Marevan', generic: 'Warfarin' }] }, basket('ciprobay'))).toEqual(['Major interaction: Ciprobay ↔ Marevan']);
  });
  it('a line with quantity 0 does not count', () => expect(warn(null, basket('brufen', 'marevan').map((b, i) => ({ ...b, qty: i })))).toEqual([]));
  it('pregnancy stops only the drugs marked avoid or contraindicated', () => {
    const stopped = DRUGS.filter((d) => warn({ pregnant: true }, [{ drug: d, qty: 1 }]).length).map((d) => d.brand);
    expect(stopped).toEqual(['Ciprobay', 'Marevan', 'Brufen', 'Lipitor', 'Zestril']);
  });
  it('two allergies to one drug give one warning that names both', () => {
    expect(warn(null, basket('klacid'), ['Macrolides', 'azithromycin'])).toEqual(['Allergy (Macrolides, azithromycin): Klacid']);
  });
  it('expired stock is always red', () => {
    const [line] = basket('panadol');
    expect(warn(null, [{ ...line, drug: { ...line.drug, shelfExpired: '2020-01' } }])).toEqual(['Expired stock: Panadol (exp 2020-01)']);
  });
  it('every warning says what it can cause and which drug can be removed', () => {
    const list = redWarnings(analyze({ pregnant: true, meds: [] }, basket('brufen', 'marevan', 'augmentin', 'klacid', 'lipitor'), ['Penicillins']));
    expect(list.length).toBeGreaterThan(5);
    for (const w of list) expect([w.text, Boolean(w.effect), w.drugIds.length > 0]).toEqual([w.text, true, true]);
  });
});

describe('penicillin allergy and a cephalosporin', () => {
  const cef = [{ qty: 1, drug: { id: 'cef', brand: 'Zinnat', generic: 'Cefuroxime', klass: 'Cephalosporin antibiotic', preg: 'Safe (B)', food: 'With food', interactions: [] } }];
  it('is red while the reaction is unknown or was serious, and a note after a mild one', () => {
    expect(warn(null, cef, ['Penicillins'])).toHaveLength(1);
    expect(warn(null, cef, ['Penicillins (serious reaction)'])).toHaveLength(1);
    const mild = analyze(null, cef, ['Penicillins (mild reaction)']);
    expect([redWarnings(mild), mild.mildCross.length, mild.blocked]).toEqual([[], 1, false]);
  });
  it('a mild reaction never lifts the warning for the same group', () => {
    expect(warn(null, cef, ['Cephalosporins (mild reaction)'])).toHaveLength(1);
  });
});

it('smaller interactions are shown once and do not block', () => {
  const a = analyze(null, basket('eltroxin', 'losec'));
  expect(a.ddi.map((d) => d.sev)).toEqual(['Moderate']);
  expect(a.blocked).toBe(false);
});

it.each([
  ['May take with or without food.', null], ['Avoid grapefruit juice.', 'Separate / avoid'], ['Take on an empty stomach.', 'Empty stomach'],
  ['30 min before breakfast.', 'Before food'], ['Take with meals.', 'With food'],
])('food advice "%s"', (food, label) => expect(foodFlag(food)?.label ?? null).toBe(label));

describe('answers the owner should look at', () => {
  const rows = [{ id: 1, tx: 'A', answer: 'Doctor lowered the dose' }, { id: 2, tx: 'B', answer: 'doctor lowered the dose.' }, { id: 3, tx: 'C', answer: 'ok' }, { id: 4, tx: 'D', answer: 'INR checked this morning, normal' }, { id: 5, tx: 'E', answer: null }];
  it('marks short and copied answers', () => expect(rows.map((r) => answerFlag(r, rows))).toEqual(['Copied', 'Copied', 'Short', null, null]));
  it('the same answer twice in one sale is not copied', () => {
    const one = rows.slice(0, 2).map((r) => ({ ...r, tx: 'A' }));
    expect(answerFlag(one[0], one)).toBe(null);
  });
});
