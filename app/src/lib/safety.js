// Rx-AI safety engine. Given a patient (or null walk-in) and a basket of
// { drug, qty }, plus the allergies known for this sale (from the profile, or
// asked at the counter), returns the clinical findings the POS clinical window renders.
// Hard blocks (pregnancy / allergy / expired / Major DDI) gate dispensing.
import { pregColor } from '../data/drugs.js';
import { g } from '../theme.js';
import { allergyHits, allergyCrosses, baseName, reactionOf } from './allergies.js';

// Classify a drug's free-text food note into a counselling flag.
export function foodFlag(food) {
  const f = food.toLowerCase();
  if (/with or without|not food related/.test(f)) return null;
  if (/separate|avoid|grapefruit/.test(f)) return { label: 'Separate / avoid', level: 'danger' };
  if (/empty stomach/.test(f)) return { label: 'Empty stomach', level: 'warn' };
  if (/before (the )?(first )?(meal|breakfast|food)/.test(f)) return { label: 'Before food', level: 'warn' };
  if (/with (food|meals?|the first bite)/.test(f)) return { label: 'With food', level: 'info' };
  if (/consistent|cranberry/.test(f)) return { label: 'Caution', level: 'warn' };
  return { label: 'Counsel', level: 'info' };
}
export const FOOD_LEVEL_COLOR = { danger: g.red, warn: g.amber, info: g.cyan };

export function analyze(patient, basket, allergies = patient?.allergies || []) {
  const items = basket.filter((b) => b.qty > 0);

  // pregnancy contraindications (hard block)
  const pregnancy = patient?.pregnant
    ? items.filter((it) => pregColor(it.drug.preg) === g.red).map((it) => ({ drug: it.drug }))
    : [];

  // allergy (hard block): same ingredient or same group; one warning per drug.
  // cross = penicillin allergy and cephalosporin, or the reverse: a hard block too,
  // except after a mild reaction, which gives a note (DECISIONS.md, entry 4)
  const checked = items.map(({ drug }) => {
    const same = allergies.filter((a) => allergyHits(a, drug));
    const cross = allergies.filter((a) => !same.includes(a) && allergyCrosses(a, drug));
    const names = [...same, ...cross.filter((a) => reactionOf(a) !== 'mild')].map(baseName);
    return { drug, same, cross, allergy: [...new Set(names)].sort().join(', ') };
  });
  const allergy = checked.filter((x) => x.allergy);
  const mildCross = checked.filter((x) => !x.allergy && x.cross.length > 0);

  // expired stock (hard block for every role): the shelf holds nothing in date
  const expired = items.filter((it) => it.drug.shelfExpired).map((it) => ({ drug: it.drug }));

  // drug–drug interactions: basket drugs' interaction lists vs (other basket + home meds)
  const homeMeds = (patient?.meds || []).map((m) => ({ generic: m.generic, brand: m.brand, home: true }));
  const universe = [
    ...items.map((it) => ({ id: it.drug.id, generic: it.drug.generic, brand: it.drug.brand, home: false })),
    ...homeMeds,
  ];
  const ddi = [];
  const seen = new Set();
  for (const it of items) {
    for (const inter of it.drug.interactions) {
      const partner = universe.find((u) => u.generic === inter.drug && u.brand !== it.drug.brand);
      if (!partner) continue;
      const key = [it.drug.brand, partner.brand].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      ddi.push({ a: it.drug.brand, b: partner.brand, sev: inter.sev, text: inter.text, home: partner.home, ids: [it.drug.id, partner.id].filter(Boolean) });
    }
  }

  // food–drug interactions to counsel
  const fdi = items
    .map((it) => ({ drug: it.drug, flag: foodFlag(it.drug.food) }))
    .filter((x) => x.flag);

  const majorDDI = ddi.filter((d) => d.sev === 'Major');
  const blocked = pregnancy.length > 0 || allergy.length > 0 || expired.length > 0 || majorDDI.length > 0;

  return { pregnancy, allergy, mildCross, expired, ddi, fdi, majorDDI, blocked };
}

// The red warnings, one entry each: { kind, text, effect, drugIds }. `text` and
// its spelling must match sale_red_warnings() in migration 0020, because the
// answers are matched to the server's warnings by `text`.
// `cross` holds the allergies to ask about: how bad was the reaction?
// Why red warnings work the way they do: DECISIONS.md, entry 1.
export function redWarnings(a) {
  const pair = (x) => [x.a, x.b].sort().join(' ↔ ');
  const all = [
    ...a.pregnancy.map(({ drug }) => ({ kind: 'pregnancy', text: `Pregnancy: ${drug.brand} (${drug.preg})`, effect: drug.pregnancy, drugIds: [drug.id] })),
    ...a.allergy.map(({ drug, allergy, same, cross }) => ({
      kind: 'allergy', text: `Allergy (${allergy}): ${drug.brand}`, drugIds: [drug.id], cross: same.length ? [] : cross,
      effect: same.length
        ? `Allergic reaction. ${drug.brand} is in the class ${drug.klass}.`
        : `Penicillins and cephalosporins can cause the same allergic reaction. ${cross.some((x) => reactionOf(x) === 'serious') ? 'This person had signs of a serious reaction before.' : 'It is not known how serious the last reaction was.'}`,
    })),
    ...a.expired.map(({ drug }) => ({ kind: 'expired', text: `Expired stock: ${drug.brand} (exp ${drug.shelfExpired})`, effect: 'All the stock on the shelf is past its expiry date.', drugIds: [drug.id] })),
    ...a.majorDDI.map((x) => ({ kind: 'interaction', text: `Major interaction: ${pair(x)}`, effect: x.text, drugIds: x.ids })),
  ];
  // two drugs that list each other are one warning, not two
  return all.filter((w, i) => all.findIndex((x) => x.text === w.text) === i);
}

// Marks answers the owner should look at: very short ones, and ones used word
// for word on another sale. `rows` are the red_warnings rows being shown.
export function answerFlag(row, rows) {
  if (!row.answer) return null;
  const norm = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const mine = norm(row.answer);
  if (mine.split(' ').length < 3) return 'Short';
  if (rows.some((r) => r.id !== row.id && r.tx !== row.tx && norm(r.answer) === mine)) return 'Copied';
  return null;
}
