import { g } from '../theme.js';

// Local distributors (suppliers).
export const SUPPLIERS = [
  'Amman Pharma Distribution',
  'Jordan Drug Store Co.',
  'Petra Medical Supplies',
  'Al-Hikma Distribution',
  'Levant Health Logistics',
];

// The shared drug catalog (prototype's `Ht`). Reused by Drug Intelligence, POS,
// Inventory and Patients. `preg` is the pregnancy-category label; severity colour
// is derived in pregColor(). `type` drives Rx (violet) vs OTC (teal) styling.
export const DRUGS = [
  {
    id: 'ciprobay', brand: 'Ciprobay', generic: 'Ciprofloxacin', strength: '500 mg', form: 'Tablet',
    klass: 'Fluoroquinolone antibiotic', type: 'Rx', preg: 'Avoid', insured: true,
    price: 5.80, cost: 3.10, margin: 47,
    shelfQty: 42, whQty: 180, min: 30, expiry: '2026-09', batch: 'CPX-2417', shelfLoc: 'A-12',
    barcode: '628014772019', origin: 'Bayer · Germany', supplier: 'Amman Pharma Distribution',
    dosing: '500 mg PO every 12h (adult). Renal adjust if CrCl < 30.',
    timing: '1h before or 2h after meals/dairy.', slots: ['Morning', 'Evening'],
    food: 'Separate 2h from dairy, antacids, iron, calcium — chelation cuts absorption.',
    pregnancy: 'Fluoroquinolones are AVOIDED in pregnancy — risk of fetal cartilage/arthropathy damage. Use a safe alternative.',
    sideEffects: ['Tendon rupture risk', 'QT prolongation', 'GI upset', 'Photosensitivity', 'CNS effects'],
    interactions: [
      { sev: 'Major', drug: 'Warfarin', text: 'Ciprofloxacin inhibits warfarin metabolism → INR spikes, serious bleeding risk.' },
      { sev: 'Moderate', drug: 'Clarithromycin', text: 'Additive QT-interval prolongation.' },
      { sev: 'Moderate', drug: 'Azithromycin', text: 'Additive QT prolongation risk.' },
      { sev: 'Minor', drug: 'Metformin', text: 'Fluoroquinolones can disturb glycemic control.' },
    ],
  },
  {
    id: 'augmentin', brand: 'Augmentin', generic: 'Amoxicillin/Clavulanate', strength: '625 mg', form: 'Tablet',
    klass: 'Penicillin (β-lactam) antibiotic', type: 'Rx', preg: 'Safe (B)', insured: true,
    price: 4.95, cost: 2.40, margin: 52,
    shelfQty: 65, whQty: 240, min: 40, expiry: '2026-05', batch: 'AUG-8841', shelfLoc: 'A-03',
    barcode: '500580920114', origin: 'GSK · UK', supplier: 'Jordan Drug Store Co.',
    dosing: '625 mg PO every 12h (adult). Pediatric weight-based.',
    timing: 'Every 12h, with food.', slots: ['Morning', 'Evening'],
    food: 'Take with the first bite of a meal to reduce GI upset.',
    pregnancy: 'Generally considered safe in pregnancy. Screen for penicillin allergy.',
    sideEffects: ['Diarrhea', 'Rash', 'Nausea', 'C. difficile risk'],
    interactions: [],
  },
  {
    id: 'marevan', brand: 'Marevan', generic: 'Warfarin', strength: '5 mg', form: 'Tablet',
    klass: 'Vitamin-K antagonist anticoagulant', type: 'Rx', preg: 'Contraindicated (X)', insured: true,
    price: 3.70, cost: 1.90, margin: 49,
    shelfQty: 12, whQty: 60, min: 20, expiry: '2026-02', batch: 'WRF-1190', shelfLoc: 'C-21 (Controlled-adjacent)',
    barcode: '506012330092', origin: 'Viatris · UK', supplier: 'Petra Medical Supplies',
    dosing: 'Individualized to target INR (2–3). Requires INR monitoring.',
    timing: 'Same time each evening; consistent daily routine.', slots: ['Evening'],
    food: 'Keep vitamin-K intake (leafy greens) consistent. Avoid cranberry juice and alcohol.',
    pregnancy: 'Teratogenic — fetal warfarin syndrome. Contraindicated in pregnancy.',
    sideEffects: ['Bleeding / bruising', 'Hematuria', 'GI bleed'],
    interactions: [
      { sev: 'Major', drug: 'Ciprofloxacin', text: 'Ciprofloxacin inhibits warfarin metabolism → INR spikes, serious bleeding risk.' },
      { sev: 'Major', drug: 'Ibuprofen', text: 'Additive bleeding risk + GI mucosal injury on top of anticoagulation.' },
      { sev: 'Major', drug: 'Clarithromycin', text: 'CYP3A4 inhibition raises warfarin effect → bleeding.' },
      { sev: 'Moderate', drug: 'Azithromycin', text: 'May modestly potentiate warfarin effect.' },
    ],
  },
  {
    id: 'brufen', brand: 'Brufen', generic: 'Ibuprofen', strength: '400 mg', form: 'Tablet',
    klass: 'NSAID', type: 'OTC', preg: 'Avoid (3rd tri)', insured: false,
    price: 2.10, cost: 0.80, margin: 62,
    shelfQty: 120, whQty: 400, min: 60, expiry: '2027-01', batch: 'IBU-5520', shelfLoc: 'B-07',
    barcode: '500127880443', origin: 'Abbott · Jordan', supplier: 'Al-Hikma Distribution',
    dosing: '400 mg PO every 6–8h PRN (max 1200 mg/day OTC).',
    timing: 'With meals; shortest effective course.', slots: ['Morning', 'Noon', 'Evening'],
    food: 'Take with food or milk to protect the stomach.',
    pregnancy: 'Avoid in 3rd trimester — premature ductus arteriosus closure & oligohydramnios.',
    sideEffects: ['GI bleeding', 'Renal impairment', 'Hypertension', 'Dyspepsia'],
    interactions: [
      { sev: 'Major', drug: 'Warfarin', text: 'Additive bleeding risk + GI mucosal injury on top of anticoagulation.' },
      { sev: 'Moderate', drug: 'Lisinopril', text: 'NSAID blunts ACE-inhibitor effect and risks acute kidney injury (triple-whammy).' },
    ],
  },
  {
    id: 'klacid', brand: 'Klacid', generic: 'Clarithromycin', strength: '500 mg', form: 'Tablet',
    klass: 'Macrolide antibiotic', type: 'Rx', preg: 'Caution (C)', insured: true,
    price: 6.40, cost: 3.60, margin: 44,
    shelfQty: 38, whQty: 120, min: 25, expiry: '2026-07', batch: 'CLR-3380', shelfLoc: 'A-09',
    barcode: '500119900551', origin: 'Abbott · Italy', supplier: 'Levant Health Logistics',
    dosing: '500 mg PO every 12h (adult).',
    timing: 'Every 12h.', slots: ['Morning', 'Evening'],
    food: 'May take with or without food.',
    pregnancy: 'Use only if benefit outweighs risk. Prefer alternatives where possible.',
    sideEffects: ['Taste disturbance', 'QT prolongation', 'GI upset', 'Hepatotoxicity'],
    interactions: [
      { sev: 'Major', drug: 'Warfarin', text: 'CYP3A4 inhibition raises warfarin effect → bleeding.' },
      { sev: 'Major', drug: 'Atorvastatin', text: 'CYP3A4 inhibition raises statin levels → myopathy / rhabdomyolysis.' },
      { sev: 'Moderate', drug: 'Ciprofloxacin', text: 'Additive QT-interval prolongation.' },
    ],
  },
  {
    id: 'lipitor', brand: 'Lipitor', generic: 'Atorvastatin', strength: '20 mg', form: 'Tablet',
    klass: 'HMG-CoA reductase inhibitor (statin)', type: 'Rx', preg: 'Contraindicated (X)', insured: true,
    price: 4.40, cost: 2.20, margin: 50,
    shelfQty: 54, whQty: 160, min: 30, expiry: '2027-03', batch: 'ATV-7711', shelfLoc: 'B-14',
    barcode: '500227110668', origin: 'Pfizer · Ireland', supplier: 'Amman Pharma Distribution',
    dosing: '20 mg PO once daily, titrate to lipid goal.',
    timing: 'Evening dosing; statin synthesis peaks at night.', slots: ['Evening'],
    food: 'Avoid grapefruit juice (raises drug levels).',
    pregnancy: 'Statins are contraindicated in pregnancy.',
    sideEffects: ['Myalgia', '↑ LFTs', 'Rare rhabdomyolysis'],
    interactions: [
      { sev: 'Major', drug: 'Clarithromycin', text: 'CYP3A4 inhibition raises statin levels → myopathy / rhabdomyolysis.' },
    ],
  },
  {
    id: 'glucophage', brand: 'Glucophage', generic: 'Metformin', strength: '850 mg', form: 'Tablet',
    klass: 'Biguanide antihyperglycemic', type: 'Rx', preg: 'Safe (B)', insured: true,
    price: 2.80, cost: 1.10, margin: 61,
    shelfQty: 88, whQty: 300, min: 50, expiry: '2027-06', batch: 'MET-2299', shelfLoc: 'B-02',
    barcode: '500330220775', origin: 'Merck · France', supplier: 'Jordan Drug Store Co.',
    dosing: '850 mg PO 1–2× daily with food.',
    timing: 'With breakfast and dinner.', slots: ['Morning', 'Evening'],
    food: 'Take with meals to limit GI side effects.',
    pregnancy: 'Often continued in pregnancy/GDM under supervision.',
    sideEffects: ['GI upset', 'Metallic taste', 'B12 deficiency', 'Rare lactic acidosis'],
    interactions: [
      { sev: 'Minor', drug: 'Ciprofloxacin', text: 'Fluoroquinolones can disturb glycemic control.' },
    ],
  },
  {
    id: 'zestril', brand: 'Zestril', generic: 'Lisinopril', strength: '10 mg', form: 'Tablet',
    klass: 'ACE inhibitor', type: 'Rx', preg: 'Contraindicated (D)', insured: true,
    price: 3.10, cost: 1.30, margin: 58,
    shelfQty: 47, whQty: 140, min: 30, expiry: '2026-11', batch: 'LIS-6610', shelfLoc: 'B-05',
    barcode: '500441330882', origin: 'AstraZeneca · UK', supplier: 'Petra Medical Supplies',
    dosing: '10 mg PO once daily, titrate to BP.',
    timing: 'Once daily, morning.', slots: ['Morning'],
    food: 'May take with or without food.',
    pregnancy: 'ACE inhibitors are contraindicated — fetal renal damage & oligohydramnios.',
    sideEffects: ['Dry cough', 'Hyperkalemia', 'Angioedema (rare)', 'Dizziness'],
    interactions: [
      { sev: 'Moderate', drug: 'Ibuprofen', text: 'NSAID blunts ACE-inhibitor effect and risks acute kidney injury (triple-whammy).' },
      { sev: 'Minor', drug: 'Amlodipine', text: 'Additive blood-pressure lowering (often intended in combination therapy).' },
    ],
  },
  {
    id: 'eltroxin', brand: 'Eltroxin', generic: 'Levothyroxine', strength: '100 mcg', form: 'Tablet',
    klass: 'Thyroid hormone', type: 'Rx', preg: 'Required (A)', insured: true,
    price: 3.30, cost: 1.50, margin: 55,
    shelfQty: 33, whQty: 90, min: 25, expiry: '2026-08', batch: 'LVT-4401', shelfLoc: 'B-11',
    barcode: '500552440998', origin: 'Aspen · Germany', supplier: 'Levant Health Logistics',
    dosing: 'Weight-based ~1.6 mcg/kg/day; titrate to TSH.',
    timing: 'Fasting, first thing in the morning.', slots: ['Morning'],
    food: 'Empty stomach, 30–60 min before breakfast. Separate 4h from calcium, iron, PPIs.',
    pregnancy: 'Essential in pregnancy; dose often increased. Continue and monitor TSH.',
    sideEffects: ['Palpitations (if over-replaced)', 'Tremor', 'Insomnia'],
    interactions: [
      { sev: 'Moderate', drug: 'Omeprazole', text: 'PPIs reduce levothyroxine absorption.' },
    ],
  },
  {
    id: 'losec', brand: 'Losec', generic: 'Omeprazole', strength: '20 mg', form: 'Capsule',
    klass: 'Proton pump inhibitor', type: 'OTC', preg: 'Caution (C)', insured: false,
    price: 2.60, cost: 1.00, margin: 62,
    shelfQty: 72, whQty: 220, min: 40, expiry: '2027-02', batch: 'OMP-9912', shelfLoc: 'B-09',
    barcode: '500663550114', origin: 'AstraZeneca · Sweden', supplier: 'Al-Hikma Distribution',
    dosing: '20 mg PO once daily before food.',
    timing: 'Before breakfast.', slots: ['Morning'],
    food: '30–60 min before the first meal of the day.',
    pregnancy: 'Use if clearly needed; prefer first-line measures.',
    sideEffects: ['Headache', 'Diarrhea', '↓ B12/Mg long-term'],
    interactions: [
      { sev: 'Moderate', drug: 'Levothyroxine', text: 'PPIs reduce levothyroxine absorption.' },
    ],
  },
  {
    id: 'zithromax', brand: 'Zithromax', generic: 'Azithromycin', strength: '500 mg', form: 'Tablet',
    klass: 'Macrolide antibiotic', type: 'Rx', preg: 'Safe (B)', insured: true,
    price: 5.20, cost: 2.80, margin: 46,
    shelfQty: 14, whQty: 100, min: 20, expiry: '2026-10', batch: 'AZI-5530', shelfLoc: 'A-06',
    barcode: '500774660223', origin: 'Pfizer · USA', supplier: 'Amman Pharma Distribution',
    dosing: '500 mg day 1, then 250 mg daily (or per regimen).',
    timing: 'Once daily, short course.', slots: ['Morning'],
    food: 'May take with or without food.',
    pregnancy: 'Considered acceptable in pregnancy when indicated.',
    sideEffects: ['QT prolongation', 'GI upset', 'Hepatic effects'],
    interactions: [
      { sev: 'Moderate', drug: 'Warfarin', text: 'May modestly potentiate warfarin effect.' },
      { sev: 'Moderate', drug: 'Ciprofloxacin', text: 'Additive QT prolongation risk.' },
    ],
  },
  {
    id: 'norvasc', brand: 'Norvasc', generic: 'Amlodipine', strength: '5 mg', form: 'Tablet',
    klass: 'Calcium channel blocker', type: 'Rx', preg: 'Caution (C)', insured: true,
    price: 2.90, cost: 1.20, margin: 59,
    shelfQty: 58, whQty: 170, min: 30, expiry: '2027-04', batch: 'AML-3320', shelfLoc: 'B-04',
    barcode: '500885770334', origin: 'Pfizer · USA', supplier: 'Petra Medical Supplies',
    dosing: '5 mg PO once daily, max 10 mg.',
    timing: 'Once daily.', slots: ['Morning'],
    food: 'May take with or without food.',
    pregnancy: 'Used selectively in pregnancy under specialist guidance.',
    sideEffects: ['Ankle edema', 'Flushing', 'Headache'],
    interactions: [
      { sev: 'Minor', drug: 'Lisinopril', text: 'Additive blood-pressure lowering (often intended in combination therapy).' },
    ],
  },
  {
    id: 'panadol', brand: 'Panadol', generic: 'Paracetamol', strength: '500 mg', form: 'Tablet',
    klass: 'Analgesic / antipyretic', type: 'OTC', preg: 'Safe', insured: false,
    price: 1.40, cost: 0.40, margin: 71,
    shelfQty: 210, whQty: 600, min: 80, expiry: '2027-09', batch: 'PCM-1102', shelfLoc: 'B-01',
    barcode: '500996880445', origin: 'GSK · Jordan', supplier: 'Al-Hikma Distribution',
    dosing: '500–1000 mg every 4–6h PRN, max 4 g/day.',
    timing: 'Every 4–6h PRN (max 4 g/day).', slots: ['PRN'],
    food: 'May take with or without food.',
    pregnancy: 'First-line analgesic/antipyretic in pregnancy at recommended doses.',
    sideEffects: ['Rare hepatotoxicity if overdosed'],
    interactions: [],
  },
  {
    id: 'ventolin', brand: 'Ventolin', generic: 'Salbutamol', strength: '100 mcg/dose', form: 'Inhaler',
    klass: 'Short-acting β2-agonist', type: 'Rx', preg: 'Safe', insured: true,
    price: 4.10, cost: 2.00, margin: 51,
    shelfQty: 41, whQty: 130, min: 25, expiry: '2026-12', batch: 'SAL-7740', shelfLoc: 'D-02',
    barcode: '500107990556', origin: 'GSK · UK', supplier: 'Jordan Drug Store Co.',
    dosing: '100–200 mcg (1–2 puffs) PRN.',
    timing: '2 puffs PRN for wheeze/exertion.', slots: ['PRN'],
    food: 'Inhaled — not food related.',
    pregnancy: 'Asthma control is essential in pregnancy; SABA considered safe.',
    sideEffects: ['Tremor', 'Tachycardia', 'Hypokalemia (high dose)'],
    interactions: [],
  },
];

// pregnancy-label → severity colour
export function pregColor(preg) {
  if (/avoid|contraindicated/i.test(preg)) return g.red;
  if (/caution/i.test(preg)) return g.amber;
  return g.green; // Safe / Required
}

// interaction severity → colour
export const SEV_COLOR = { Major: g.red, Moderate: g.amber, Minor: g.cyan };

// Rx → violet, OTC → teal
// Shelf categories for finding a drug quickly, read from its therapeutic class.
// A class that fits none of them shows as "Other".
const CATEGORIES = [
  ['Antibiotics', /antibiotic/i],
  ['Blood thinners', /anticoagulant|antiplatelet/i],
  ['Breathing', /β2-agonist|bronchodilator|inhaled/i],
  ['Diabetes', /antihyperglycemic|insulin|diabet/i],
  ['Heart & cholesterol', /ACE inhibitor|statin|calcium channel|β-blocker|diuretic|angiotensin/i],
  ['Hormones', /hormone/i],
  ['Pain & fever', /NSAID|analgesic|antipyretic/i],
  ['Stomach', /proton pump|antacid|H2/i],
];
export const categoryOf = (drug) => CATEGORIES.find(([, re]) => re.test(drug.klass || ''))?.[0] || 'Other';

export const typeColor = (type) => (type === 'OTC' ? g.teal : g.violet);
export const typeGrad = (type) => (type === 'OTC' ? g.gTeal : g.gViolet);
