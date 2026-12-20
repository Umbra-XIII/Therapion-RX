// Patient roster (prototype's `Ku`). Home meds (`meds`) reference catalog drugs
// by generic so the Rx-AI safety engine can scan basket × home-meds for DDIs.
export const PATIENTS = [
  {
    id: 'P-1042', name: 'Layla', age: 29, sex: 'F', phone: '+962 79 555 1042',
    tier: 'Silver', points: 1240, insurance: 'MedNet',
    pregnant: true, trimester: '2nd', allergies: ['Penicillin'], chronic: [],
    meds: [],
    notes: ['Confirmed pregnancy at last visit — flag all dispensing for fetal safety.', 'Prefers SMS reminders.'],
    lastVisit: '2 days ago',
  },
  {
    id: 'P-0871', name: 'Ahmad', age: 64, sex: 'M', phone: '+962 77 412 0871',
    tier: 'Gold', points: 5380, insurance: 'Royal',
    pregnant: false, allergies: ['Sulfonamides'], chronic: ['Atrial fibrillation', 'Hypertension', 'Type 2 diabetes'],
    meds: [
      { brand: 'Marevan', strength: '5 mg', generic: 'Warfarin', timing: 'Same time each evening; consistent daily routine.' },
      { brand: 'Zestril', strength: '10 mg', generic: 'Lisinopril', timing: 'Once daily, morning.' },
      { brand: 'Glucophage', strength: '850 mg', generic: 'Metformin', timing: 'With breakfast and dinner.' },
    ],
    notes: ['On chronic warfarin — INR last 2.4.', 'High interaction risk: verify every new Rx against warfarin.'],
    lastVisit: 'Today',
  },
  {
    id: 'P-1199', name: 'Elo Mus', age: 41, sex: 'F', phone: '+962 78 901 1199',
    tier: 'Bronze', points: 420, insurance: 'None (cash)',
    pregnant: false, allergies: [], chronic: ['Hypothyroidism', 'GERD'],
    meds: [
      { brand: 'Eltroxin', strength: '100 mcg', generic: 'Levothyroxine', timing: 'Fasting, first thing in the morning.' },
      { brand: 'Losec', strength: '20 mg', generic: 'Omeprazole', timing: 'Before breakfast.' },
    ],
    notes: ['Counsel on levothyroxine timing vs. PPI separation.'],
    lastVisit: '1 week ago',
  },
  {
    id: 'P-1320', name: 'Muataz Al-Obaidi', age: 7, sex: 'M', weightKg: 23, phone: '+962 79 220 1320',
    tier: null, points: 0, insurance: 'MedNet',
    pregnant: false, allergies: [], chronic: ['Asthma'],
    meds: [
      { brand: 'Ventolin', strength: '100 mcg/dose', generic: 'Salbutamol', timing: '2 puffs PRN for wheeze/exertion.' },
    ],
    notes: ['Pediatric — weight 23 kg. Always weight-dose.', 'Parent dispenses; demonstrate inhaler + spacer.'],
    lastVisit: '3 days ago',
  },
  {
    id: 'P-0560', name: 'Sara', age: 55, sex: 'F', phone: '+962 77 765 0560',
    tier: 'Gold', points: 6110, insurance: 'Royal',
    pregnant: false, allergies: [], chronic: ['Type 2 diabetes', 'Dyslipidemia'],
    meds: [
      { brand: 'Glucophage', strength: '850 mg', generic: 'Metformin', timing: 'With breakfast and dinner.' },
      { brand: 'Lipitor', strength: '20 mg', generic: 'Atorvastatin', timing: 'Evening dosing; statin synthesis peaks at night.' },
    ],
    notes: ['Statin myalgia previously — review tolerance.', 'Loyalty: eligible for adherence reward.'],
    lastVisit: '5 days ago',
  },
  {
    id: 'P-0233', name: 'Michael', age: 48, sex: 'M', phone: '+962 78 334 0233',
    tier: 'Silver', points: 980, insurance: 'MedNet',
    pregnant: false, allergies: [], chronic: ['Hypertension'],
    meds: [
      { brand: 'Norvasc', strength: '5 mg', generic: 'Amlodipine', timing: 'Once daily.' },
    ],
    notes: ['Ankle edema reported — likely amlodipine related.'],
    lastVisit: '2 weeks ago',
  },
];

export const patientLabel = (p) => `${p.name} - ${p.age}${p.sex} - ${p.id}`;
