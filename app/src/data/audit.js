import { g } from '../theme.js';

// Tabbed "Audit records" — each window is columns + rows (prototype seed data).
export const AUDIT_TABS = [
  {
    key: 'dispensed', label: 'Drugs dispensed',
    columns: ['Drug', 'Type', 'Dispensed by', 'Date', 'Time', 'Barcode', 'Shelf', 'Community', 'Cost', 'Expiry'],
    rows: [
      ['Ciprobay 500 mg', 'Rx', 'Dr. Anas Nweiran', '2026-06-19', '14:24', '628014772019', 'A-12', 'JD 5.80', 'JD 3.10', '2026-09'],
      ['Panadol 500 mg', 'OTC', 'Aseel Qasem', '2026-06-19', '13:50', '500996880445', 'B-01', 'JD 1.40', 'JD 0.40', '2027-09'],
      ['Augmentin 625 mg', 'Rx', 'Dr. Anas Nweiran', '2026-06-19', '11:30', '500580920114', 'A-03', 'JD 4.95', 'JD 2.40', '2026-05'],
      ['Glucophage 850 mg', 'Rx', 'Dr. Joseph Joster', '2026-06-18', '17:05', '500330220775', 'B-02', 'JD 2.80', 'JD 1.10', '2027-06'],
      ['Ventolin inhaler', 'Rx', 'Aseel Qasem', '2026-06-18', '10:12', '500107990556', 'D-02', 'JD 4.10', 'JD 2.00', '2026-12'],
    ],
  },
  {
    key: 'price', label: 'Price edits',
    columns: ['Drug', 'Edited by', 'Old', 'New', 'Date', 'Time'],
    rows: [
      ['Lipitor 20 mg', 'Dr. Joseph Joster', 'JD 4.40', 'JD 4.60', '2026-06-19', '14:19'],
      ['Ciprobay 500 mg', 'Dr. Joseph Joster', 'JD 5.60', 'JD 5.80', '2026-06-18', '09:15'],
      ['Klacid 500 mg', 'Dr. Anas Nweiran', 'JD 6.20', 'JD 6.40', '2026-06-17', '16:40'],
    ],
  },
  {
    key: 'stock', label: 'Stock receive',
    columns: ['Drug', 'Qty', 'Received by', 'Date', 'Time', 'Batch'],
    rows: [
      ['Augmentin 625 mg', '+120', 'King Kong', '2026-06-19', '14:02', 'AUG-8841'],
      ['Panadol 500 mg', '+300', 'King Kong', '2026-06-18', '09:40', 'PCM-1102'],
      ['Glucophage 850 mg', '+150', 'King Kong', '2026-06-17', '11:25', 'MET-2299'],
    ],
  },
  {
    key: 'invoice', label: 'Invoice records',
    columns: ['Invoice', 'Status', 'By', 'Date / time', 'Items', 'Total'],
    rows: [
      ['TX-90431', 'Completed', 'Dr. Anas Nweiran', '2026-06-19 14:22', '3', 'JD 9.60'],
      ['TX-90427', 'Completed', 'Aseel Qasem', '2026-06-19 13:12', '4', 'JD 12.80'],
      ['TX-90419', 'Voided', 'Fadi Barakat', '2026-06-19 13:40', '2', 'JD 7.20'],
    ],
  },
  {
    key: 'safety', label: 'Safety blocks',
    columns: ['Drug', 'Patient', 'Reason', 'Severity', 'By', 'Date / time'],
    rows: [
      ['Ciprobay 500 mg', 'P-1042', 'Pregnancy contraindication', 'Critical', 'QA AI', '2026-06-19 13:05'],
      ['Augmentin 625 mg', 'P-1042', 'Penicillin allergy', 'Critical', 'QA AI', '2026-06-18 16:20'],
      ['Marevan 5 mg', 'P-0871', 'Major DDI (warfarin)', 'Critical', 'QA AI', '2026-06-18 10:48'],
    ],
  },
  {
    key: 'reports', label: 'Report exports',
    columns: ['Report', 'Format', 'Range', 'By', 'Date / time'],
    rows: [
      ['Daily cash report', 'PDF', '2026-06-19', 'Sami Daoud', '2026-06-19 12:58'],
      ['MTD sales summary', 'CSV', 'Jun 2026', 'Sami Daoud', '2026-06-19 09:10'],
      ['Patient record (Art. 15)', 'JSON', 'Ahmad', 'Dr. Joseph Joster', '2026-06-18 15:33'],
    ],
  },
];

// risk/severity colours for the live timeline (the log itself reads from the
// hash-chained audit_log table via lib/db.js listAudit)
export const SEV_COLOR = {
  Normal: g.green,
  Sensitive: g.amber,
  'AI blocked': g.red,
  Override: g.magenta,
};
