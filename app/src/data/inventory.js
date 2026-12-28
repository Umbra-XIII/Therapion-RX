// Supplier contacts (the catalog only stores names). Seed data.
export const SUPPLIER_INFO = {
  'Amman Pharma Distribution': { contact: 'Rana Khalil', mobile: '+962 79 100 2020', email: 'orders@ammanpharma.jo' },
  'Jordan Drug Store Co.': { contact: 'Yousef Haddad', mobile: '+962 77 200 3030', email: 'po@jordandrug.jo' },
  'Petra Medical Supplies': { contact: 'Lina Saad', mobile: '+962 78 300 4040', email: 'supply@petramed.jo' },
  'Al-Hikma Distribution': { contact: 'Omar Nasser', mobile: '+962 79 400 5050', email: 'orders@alhikma.jo' },
  'Levant Health Logistics': { contact: 'Maya Aziz', mobile: '+962 77 500 6060', email: 'logistics@levanthealth.jo' },
};

// GDSP receiving-inspection checklist — all must pass before stock enters WH.
export const INSPECTION_CHECKS = [
  { key: 'temp', label: 'Temperature within 15–25°C (cold-chain intact)' },
  { key: 'pack', label: 'Packaging intact — no damage or tampering' },
  { key: 'expiry', label: 'Remaining shelf life > 12 months on receipt', auto: true }, // worked out from the expiry date
  { key: 'docs', label: 'Delivery note / PO and batch numbers match' },
];
