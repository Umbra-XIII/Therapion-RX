// Role-based module access. The live matrix is the `role_permissions` table
// (owner-editable in Roles & Access; RxApp reads it via getRolePermissions);
// DEFAULT_PERMS is only the pre-fetch fallback. Dashboard is always allowed;
// `roles` is owner-only.
export const PERM_MODULES = [
  { key: 'pos', label: 'Point of Sale' },
  { key: 'drugs', label: 'Drug Intelligence' },
  { key: 'patients', label: 'Patients & CRM' },
  { key: 'inventory', label: 'Inventory & Warehouse' },
  { key: 'sales', label: 'Sales & Analytics' },
  { key: 'payroll', label: 'Payroll' },
  { key: 'audit', label: 'Audit & QA AI' },
  { key: 'roles', label: 'Roles & Access', mgmt: true },
];

export const PERM_ROLES = [
  { key: 'owner', label: 'Owner' },
  { key: 'pharmacist', label: 'Pharmacist' },
  { key: 'assistant', label: 'Assistant' },
  { key: 'accountant', label: 'Accountant' },
  { key: 'storekeeper', label: 'Storekeeper' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'auditor', label: 'Auditor' },
];

export const DEFAULT_PERMS = {
  owner: ['pos', 'drugs', 'patients', 'inventory', 'sales', 'payroll', 'audit', 'roles'],
  pharmacist: ['pos', 'drugs', 'patients', 'inventory', 'sales', 'audit'],
  assistant: ['pos', 'drugs', 'patients'],
  accountant: ['sales', 'payroll'],
  storekeeper: ['inventory'],
  delivery: ['pos'],
  auditor: ['audit', 'inventory', 'drugs'],
};

// Roles that may continue a sale after a red safety warning (with a reason).
// complete_sale enforces the same list on the server (migration 0017).
export const canOverrideSafety = (roleKey) => roleKey === 'owner' || roleKey === 'pharmacist';

// owner always has everything; `roles` stays owner-only regardless of saved state.
export function effectivePerms(roleKey, permsMap) {
  if (roleKey === 'owner') return PERM_MODULES.map((m) => m.key);
  const map = permsMap || DEFAULT_PERMS;
  return (map[roleKey] || DEFAULT_PERMS[roleKey] || []).filter((k) => k !== 'roles');
}

// nav keys a role may see (dashboard is always on).
// marketplace / phbusiness / settings are wave-1 client-side routes visible to
// all signed-in staff (they get real app_module enum values + matrix rows when
// the features land); sourcing (Suppliers & PO, moved out of Inventory) keeps
// following the inventory module so no one gains or loses access.
export function allowedNav(roleKey, permsMap) {
  const set = new Set(['dashboard', 'marketplace', 'phbusiness', 'settings', ...effectivePerms(roleKey, permsMap)]);
  if (set.has('inventory')) set.add('sourcing');
  return set;
}
