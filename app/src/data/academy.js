// Academy seed/demo content. The prototype's AI features fall back to bundled
// demo content (no live key in the browser) — these reproduce that behaviour.

export const CASE_DOMAINS = ['Cardiovascular', 'Renal', 'Neurological', 'Endocrine', 'Respiratory', 'Infectious disease', 'Gastrointestinal', 'Pediatrics'];
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export const EXAM_DOMAINS = ['Mixed', 'Cardiology', 'Endocrine / diabetes', 'Infectious disease', 'Respiratory', 'GI / hepatic', 'Anticoagulation'];
export const EXAM_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
export const ENCY_DOMAINS = ['Cardiology', 'Endocrine / diabetes', 'Infectious disease', 'Respiratory', 'GI / hepatic', 'Anticoagulation'];

export const HOW_IT_WORKS = [
  { title: 'Pharmacy builds the data', text: 'Anonymised patient profiles + dispensing patterns feed the model.' },
  { title: 'AI synthesises a case', text: 'A fresh, realistic vignette with vitals, labs and a clinical task.' },
  { title: 'You decide & counsel', text: 'Write your assessment and management plan in free text.' },
  { title: 'Simulated outcome', text: 'The patient improves, stays stable, or deteriorates from your plan.' },
];

// demo case vignettes by domain (synthesised look — never reused verbatim)
const VIGNETTES = {
  Cardiovascular: { who: '64-year-old man with atrial fibrillation on warfarin', presentation: 'Presents for a new antibiotic after a dental abscess. INR last week 2.4.', vitals: 'BP 138/86 · HR 78 irreg · afebrile', labs: 'INR 2.4 · eGFR 62', task: 'Choose a safe antibiotic and an INR monitoring plan; counsel on interaction risk.' },
  'Infectious disease': { who: '29-year-old woman, 2nd-trimester pregnant', presentation: 'Requests an antibiotic for a UTI. Penicillin allergy on file.', vitals: 'BP 110/70 · HR 88 · T 37.6°C', labs: 'Urine nitrites +ve', task: 'Select a pregnancy-safe, non-penicillin agent and counsel appropriately.' },
  Endocrine: { who: '41-year-old woman with hypothyroidism', presentation: 'Started omeprazole for reflux; reports fatigue returning.', vitals: 'BP 118/74 · HR 64', labs: 'TSH 6.8 (rising)', task: 'Explain the absorption interaction and advise on dose timing/separation.' },
  Respiratory: { who: '7-year-old boy (23 kg) with asthma', presentation: 'Increasing night cough and wheeze, using the inhaler more often.', vitals: 'RR 26 · SpO₂ 95% · mild recession', labs: 'PEF 70% predicted', task: 'Assess control, weight-dose appropriately, and demonstrate inhaler + spacer.' },
};
export function generateCase(domain) {
  const v = VIGNETTES[domain] || VIGNETTES.Cardiovascular;
  return { domain, ...v, seed: 'CG-' + Math.floor(100000 + Math.random() * 899999) };
}

// demo MCQ paper (synthesised per candidate)
export const MCQ_BANK = [
  { q: 'A patient on warfarin starts ciprofloxacin. What is the main risk?', opts: ['Reduced INR', 'Elevated INR & bleeding', 'No interaction', 'Renal failure'], answer: 1 },
  { q: 'Levothyroxine absorption is reduced by which co-administered drug?', opts: ['Paracetamol', 'Omeprazole', 'Amlodipine', 'Salbutamol'], answer: 1 },
  { q: 'Which analgesic is first-line in pregnancy?', opts: ['Ibuprofen', 'Paracetamol', 'Naproxen', 'Aspirin'], answer: 1 },
  { q: 'Ciprofloxacin should be separated from which to preserve absorption?', opts: ['Water', 'Dairy / calcium / iron', 'Paracetamol', 'Air'], answer: 1 },
  { q: 'A statin + clarithromycin combination raises the risk of:', opts: ['Hypotension', 'Myopathy / rhabdomyolysis', 'Hyperthyroidism', 'Constipation'], answer: 1 },
];

// My Cases seed
export const SEED_CASES = [
  { id: 'c1', title: 'Anticoagulated patient with a new infection', domains: ['Cardiovascular', 'ID'], difficulty: 'Hard', when: 'Yesterday', score: 88, outcome: 'Patient improved', fav: true },
  { id: 'c2', title: 'Pregnant patient requesting an antibiotic', domains: ['ID'], difficulty: 'Medium', when: '2 days ago', score: 72, outcome: 'Patient stable', fav: true },
  { id: 'c3', title: 'Statin intolerance work-up', domains: ['Cardiovascular'], difficulty: 'Medium', when: '4 days ago', score: 54, outcome: 'Patient stable' },
  { id: 'c4', title: 'Pediatric asthma exacerbation', domains: ['Respiratory', 'Peds'], difficulty: 'Hard', when: '4 days ago', score: null, outcome: 'In progress' },
  { id: 'c5', title: 'Thyroid replacement and absorption timing', domains: ['Endocrine'], difficulty: 'Easy', when: '1 week ago', score: 95, outcome: 'Patient improved' },
];

export const AGGREGATED_MISTAKES = [
  { label: 'Missed warfarin–antibiotic interaction', pct: 38 },
  { label: 'Did not adjust pediatric dose by weight', pct: 31 },
  { label: 'Overlooked pregnancy contraindication', pct: 27 },
  { label: 'Ignored renal dosing', pct: 22 },
  { label: 'No INR / lab monitoring plan', pct: 19 },
];
