// Which drugs an allergy matches, and the list to choose from (DECISIONS.md, entries 3 and 4).
import { describe, expect, it } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { allergyCrosses, allergyHits, allergyOptions, baseName, canCheck, closest, reactionOf, withReaction } from '../../src/lib/allergies.js';

const drug = (id) => DRUGS.find((d) => d.id === id);
const matches = (allergy) => DRUGS.filter((d) => allergyHits(allergy, d)).map((d) => d.brand);

describe('an allergy matches', () => {
  it.each([
    ['Penicillins', ['Augmentin']], ['amoxicillin', ['Augmentin']], ['Clavulanate', ['Augmentin']],
    ['Macrolides', ['Klacid', 'Zithromax']], ['erythromycin', ['Klacid', 'Zithromax']],
    ['Quinolones', ['Ciprobay']], ['aspirin', ['Brufen']], ['NSAIDs and aspirin', ['Brufen']],
    ['ACE inhibitors', ['Zestril']], ['Ramipril', ['Zestril']], ['  WARFARIN ', ['Marevan']], ['Statins', ['Lipitor']],
  ])('%s', (allergy, brands) => expect(matches(allergy)).toEqual(brands));

  it.each([
    ['', []], ['   ', []], ['Latex', []], ['Sulfonamide antibiotics', []], ['Cephalosporins', []], ['Tetracyclines', []],
  ])('nothing for "%s"', (allergy, brands) => expect(matches(allergy)).toEqual(brands));

  it('sulfate and sulfonylurea are not sulfonamide antibiotics', () => {
    expect(allergyHits('Sulfa', { generic: 'Ferrous sulfate', klass: 'Iron supplement' })).toBe(false);
    expect(allergyHits('Sulfonamide antibiotics', { generic: 'Glibenclamide', klass: 'Sulfonylurea' })).toBe(false);
    expect(allergyHits('Sulfa', { generic: 'Trimethoprim/Sulfamethoxazole', klass: 'Antibiotic' })).toBe(true);
  });
});

describe('penicillins and cephalosporins', () => {
  const cef = { generic: 'Cefuroxime', klass: 'Cephalosporin antibiotic' };
  it('cross both ways, and with nothing else', () => {
    expect(allergyCrosses('Penicillins', cef)).toBe(true);
    expect(allergyCrosses('Cephalosporins', drug('augmentin'))).toBe(true);
    expect(allergyCrosses('Macrolides', cef)).toBe(false);
    expect(allergyCrosses('Penicillins', drug('klacid'))).toBe(false);
  });

  it('the reaction is kept with the name and can be changed', () => {
    const mild = withReaction('Penicillins', 'mild');
    expect([mild, reactionOf(mild), baseName(mild)]).toEqual(['Penicillins (mild reaction)', 'mild', 'Penicillins']);
    expect(withReaction(mild, 'serious')).toBe('Penicillins (serious reaction)');
    expect(withReaction(mild, null)).toBe('Penicillins');
    expect(reactionOf('Penicillins')).toBe(null);
    expect(allergyHits(mild, drug('augmentin'))).toBe(true);
  });
});

describe('the list to choose from', () => {
  const options = allergyOptions(DRUGS);
  it('has the 8 groups and every ingredient once', () => {
    expect(options.filter((o) => o.isGroup)).toHaveLength(8);
    expect(options.filter((o) => !o.isGroup).map((o) => o.name).sort()).toEqual([...new Set(DRUGS.map((d) => d.generic))].sort());
  });
  it('offers only names the app can check', () => expect(options.filter((o) => !canCheck(o.name, DRUGS))).toEqual([]));
  it('says when a name cannot be checked', () => expect(['Latex', 'penicillens'].map((a) => canCheck(a, DRUGS))).toEqual([false, false]));
  it.each([['penicillens', 'Penicillins'], ['warfrin', 'Warfarin'], ['ibuprofin', 'Ibuprofen'], ['Latex', null], ['pen', null]])('"%s" most likely means %s', (typed, meant) => {
    const found = closest(typed, options);
    if (meant === 'Ibuprofen') expect(['Ibuprofen', 'NSAIDs and aspirin']).toContain(found);
    else expect(found).toBe(meant);
  });
});
