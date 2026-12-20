// Rx-AI safety engine. Given a patient (or null walk-in) and a basket of
// { drug, qty }, returns the clinical findings the POS clinical window renders.
// Hard blocks (pregnancy / allergy / expired / Major DDI) gate dispensing.
import { pregColor } from '../data/drugs.js';
import { g } from '../theme.js';

// "today" for expiry checks (YYYY-MM, local time — no more frozen prototype date).
const now = new Date();
const TODAY_YM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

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

export function analyze(patient, basket) {
  const items = basket.filter((b) => b.qty > 0);

  // pregnancy contraindications (hard block)
  const pregnancy = patient?.pregnant
    ? items.filter((it) => pregColor(it.drug.preg) === g.red).map((it) => ({ drug: it.drug }))
    : [];

  // allergy (hard block): allergy keyword vs drug class
  const allergy = [];
  for (const al of patient?.allergies || []) {
    const key = al.toLowerCase().replace(/s$/, '');
    for (const it of items) {
      if (it.drug.klass.toLowerCase().includes(key)) allergy.push({ drug: it.drug, allergy: al });
    }
  }

  // expired stock (hard block)
  const expired = items.filter((it) => it.drug.expiry < TODAY_YM).map((it) => ({ drug: it.drug }));

  // drug–drug interactions: basket drugs' interaction lists vs (other basket + home meds)
  const homeMeds = (patient?.meds || []).map((m) => ({ generic: m.generic, brand: m.brand, home: true }));
  const universe = [
    ...items.map((it) => ({ generic: it.drug.generic, brand: it.drug.brand, home: false })),
    ...homeMeds,
  ];
  const ddi = [];
  const seen = new Set();
  for (const it of items) {
    for (const inter of it.drug.interactions) {
      const partner = universe.find((u) => u.generic === inter.drug && u.brand !== it.drug.brand);
      if (!partner) continue;
      const key = [it.drug.brand, inter.drug].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      ddi.push({ a: it.drug.brand, b: partner.brand, sev: inter.sev, text: inter.text, home: partner.home });
    }
  }

  // food–drug interactions to counsel
  const fdi = items
    .map((it) => ({ drug: it.drug, flag: foodFlag(it.drug.food) }))
    .filter((x) => x.flag);

  const majorDDI = ddi.filter((d) => d.sev === 'Major');
  const blocked = pregnancy.length > 0 || allergy.length > 0 || expired.length > 0 || majorDDI.length > 0;

  return { pregnancy, allergy, expired, ddi, fdi, majorDDI, blocked };
}

// flat list of active hard-block reasons (for the override modal)
export function blockReasons(a) {
  const r = [];
  a.pregnancy.forEach((x) => r.push(`Pregnancy: ${x.drug.brand} (${x.drug.preg})`));
  a.allergy.forEach((x) => r.push(`Allergy (${x.allergy}): ${x.drug.brand}`));
  a.expired.forEach((x) => r.push(`Expired stock: ${x.drug.brand} (exp ${x.drug.expiry})`));
  a.majorDDI.forEach((x) => r.push(`Major interaction: ${x.a} ↔ ${x.b}`));
  return r;
}
