import { g } from '../theme.js';

// Therapion RX staff roles — static label/icon lookup, keyed by the DB's
// `rx_role` enum. Real identity (name, which role) now comes from Supabase
// Auth + the `staff` table (see lib/db.js); this just maps a role key to its
// display label/icon/gradient for the signed-in UI.
export const RX_ROLES = [
  { key: 'owner', label: 'Owner / Pharmacist-in-charge', icon: 'shield-check', grad: g.gPrimary },
  { key: 'pharmacist', label: 'Pharmacist', icon: 'stethoscope', grad: g.gViolet },
  { key: 'assistant', label: 'Assistant', icon: 'users', grad: g.gTeal },
  { key: 'accountant', label: 'Accountant', icon: 'wallet', grad: g.gViolet },
  { key: 'storekeeper', label: 'Storekeeper', icon: 'boxes', grad: g.gTeal },
  { key: 'delivery', label: 'Delivery', icon: 'truck', grad: g.gPrimary },
  { key: 'auditor', label: 'Auditor', icon: 'fingerprint', grad: g.gHot },
];

// Therapion AI Academy roles — same lookup, keyed by the DB's `academy_role` enum.
export const ACADEMY_ROLES = [
  { key: 'academic', label: 'Academic', icon: 'book-open', grad: g.gViolet },
  { key: 'student', label: 'Student', icon: 'graduation-cap', grad: g.gTeal },
];
