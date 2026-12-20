// Therapion RX navigation. `label` is the full name (route title + tooltip);
// `short` is the concise label shown on the horizontal top-nav pill.
// Dashboard leads; Settings closes the bar. marketplace / phbusiness / settings
// are wave-1 client-side routes (no DB module yet — see data/perms.js);
// sourcing is the Suppliers & PO area moved out of Inventory.
export const RX_NAV = [
  { key: 'dashboard', label: 'Dashboard', short: 'Dashboard', icon: 'bar-chart' },
  { key: 'pos', label: 'Point of Sale', short: 'Point of Sale', icon: 'scan-line' },
  { key: 'drugs', label: 'Drug Intelligence', short: 'Drugs', icon: 'pill' },
  { key: 'patients', label: 'Patients & CRM', short: 'Patients', icon: 'users' },
  { key: 'inventory', label: 'Inventory & Warehouse', short: 'Inventory', icon: 'boxes' },
  { key: 'sourcing', label: 'Sourcing — Suppliers & Purchase Orders', short: 'Sourcing', icon: 'truck' },
  { key: 'marketplace', label: 'Ph Mall Marketplace', short: 'Marketplace', icon: 'store' },
  { key: 'phbusiness', label: 'Ph Business', short: 'Ph Business', icon: 'briefcase' },
  { key: 'sales', label: 'Sales & Analytics', short: 'Sales', icon: 'trending-up' },
  { key: 'payroll', label: 'Payroll', short: 'Payroll', icon: 'wallet' },
  { key: 'roles', label: 'Roles & Access', short: 'Roles', icon: 'shield-check' },
  { key: 'audit', label: 'Audit & QA AI', short: 'Audit', icon: 'fingerprint' },
  { key: 'settings', label: 'Settings', short: 'Settings', icon: 'settings' },
];
