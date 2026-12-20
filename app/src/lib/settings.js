import { getPharmacySettings, savePharmacySettings } from './db.js';

export const DEFAULT_PHARMACY_SETTINGS = {
  id: null,
  name: '',
  branchName: 'Main Branch',
  licenseNumber: '',
  taxNumber: '',
  phone: '',
  email: '',
  address: '',
  city: 'Amman',
  country: 'Jordan',
  region: 'eu-central-1',
  language: 'en',
  currency: 'JOD',
  timezone: 'Asia/Amman',
  dateFormat: 'DD/MM/YYYY',
  taxEnabled: false,
  taxRate: 0,
  paymentMethods: ['Cash', 'Card'],
  cashierShiftsEnabled: true,
  deliveryEnabled: false,
  deliveryFee: 0,
  warehouseName: 'Main Warehouse',
  receiptHeader: '',
  receiptFooter: 'Thank you for choosing our pharmacy.',
  receiptShowTax: true,
  labelShowPrice: true,
  labelShowExpiry: true,
  fefoEnabled: true,
  expiryWarningDays: 90,
  expiryCriticalDays: 30,
  lowStockAlerts: true,
  completedSteps: [],
};

const draftKey = (id) => `therapion:pharmacy-setup:${id || 'unknown'}`;

function readDeviceDraft(id) {
  try {
    const value = localStorage.getItem(draftKey(id));
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function loadPharmacySetup() {
  const remote = await getPharmacySettings();
  const base = {
    ...DEFAULT_PHARMACY_SETTINGS,
    ...remote.settings,
    receiptHeader: remote.settings.receiptHeader || remote.settings.name || '',
  };
  const deviceDraft = remote.schemaReady ? null : readDeviceDraft(base.id);
  return {
    settings: deviceDraft ? { ...base, ...deviceDraft, id: base.id } : base,
    schemaReady: remote.schemaReady,
    source: remote.schemaReady ? 'cloud' : 'device',
  };
}

export async function persistPharmacySetup(settings, schemaReady) {
  if (schemaReady) {
    const saved = await savePharmacySettings(settings);
    try { localStorage.removeItem(draftKey(saved.id)); } catch { /* storage may be blocked */ }
    return { settings: saved, schemaReady: true, source: 'cloud' };
  }

  localStorage.setItem(draftKey(settings.id), JSON.stringify(settings));
  return { settings, schemaReady: false, source: 'device' };
}

export async function discardPharmacySetupDraft(id) {
  try { localStorage.removeItem(draftKey(id)); } catch { /* storage may be blocked */ }
  return loadPharmacySetup();
}
