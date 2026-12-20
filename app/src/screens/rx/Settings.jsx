import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton, PrimaryButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { DEFAULT_PHARMACY_SETTINGS, discardPharmacySetupDraft, loadPharmacySetup, persistPharmacySetup } from '../../lib/settings.js';
import useLoad from '../../lib/useLoad.js';

const STEPS = [
  { id: 'identity', no: '01', icon: 'store', label: 'Pharmacy identity', sub: 'Business and branch details' },
  { id: 'regional', no: '02', icon: 'settings', label: 'Regional defaults', sub: 'Language, currency and time' },
  { id: 'checkout', no: '03', icon: 'credit-card', label: 'Checkout', sub: 'Tax and payment methods' },
  { id: 'operations', no: '04', icon: 'workflow', label: 'Operations', sub: 'Shifts, delivery and warehouse' },
  { id: 'documents', no: '05', icon: 'printer', label: 'Receipts & labels', sub: 'Printed customer information' },
  { id: 'stock', no: '06', icon: 'boxes', label: 'Stock safety', sub: 'FEFO, expiry and low stock' },
];

const PAYMENT_METHODS = ['Cash', 'Card', 'Insurance', 'Mobile wallet', 'Bank transfer'];
const fieldStyle = {
  width: '100%', padding: '10px 12px', borderRadius: 11, background: g.fill,
  border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5,
};

function Field({ label, hint, readOnly, style, ...props }) {
  return (
    <label style={{ display: 'block', ...style }}>
      <div style={{ fontSize: 11.5, color: g.dim, fontWeight: 700, marginBottom: 6 }}>{label}</div>
      <input {...props} readOnly={readOnly} style={{ ...fieldStyle, opacity: readOnly ? 0.68 : 1 }} />
      {hint && <div style={{ marginTop: 5, color: g.faint, fontSize: 10.5, lineHeight: 1.4 }}>{hint}</div>}
    </label>
  );
}

function SelectField({ label, hint, disabled, children, style, ...props }) {
  return (
    <label style={{ display: 'block', ...style }}>
      <div style={{ fontSize: 11.5, color: g.dim, fontWeight: 700, marginBottom: 6 }}>{label}</div>
      <select {...props} disabled={disabled} style={{ ...fieldStyle, appearance: 'none', opacity: disabled ? 0.68 : 1 }}>
        {children}
      </select>
      {hint && <div style={{ marginTop: 5, color: g.faint, fontSize: 10.5, lineHeight: 1.4 }}>{hint}</div>}
    </label>
  );
}

function ToggleRow({ icon, title, text, checked, onChange, disabled }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 13px', borderRadius: 12, background: g.fill, border: `1px solid ${checked ? tint(g.violet, 0.42) : g.line}` }}>
      <div style={{ width: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', color: checked ? g.violet : g.faint, background: checked ? tint(g.violet, 0.12) : g.fill, flexShrink: 0 }}>
        <Icon name={icon} size={16} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: g.head }}>{title}</div>
        <div style={{ fontSize: 10.5, color: g.faint, lineHeight: 1.4 }}>{text}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        style={{ width: 44, height: 24, padding: 3, borderRadius: 999, border: `1px solid ${checked ? g.violet : g.line}`, background: checked ? tint(g.violet, 0.28) : g.track, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.65 : 1, flexShrink: 0 }}
      >
        <span style={{ display: 'block', width: 16, height: 16, borderRadius: '50%', background: checked ? g.violet : g.faint, transform: checked ? 'translateX(18px)' : 'translateX(0)', transition: '0.18s' }} />
      </button>
    </div>
  );
}

function SectionIntro({ icon, title, text, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingBottom: 14, marginBottom: 16, borderBottom: `1px solid ${g.lineSoft}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
        <div style={{ width: 38, height: 38, borderRadius: 12, display: 'grid', placeItems: 'center', color: g.cyan, background: tint(g.cyan, 0.1), border: `1px solid ${tint(g.cyan, 0.28)}` }}>
          <Icon name={icon} size={18} />
        </div>
        <div>
          <div style={{ fontSize: 17, color: g.head, fontWeight: 800 }}>{title}</div>
          <div style={{ fontSize: 11.5, color: g.faint, marginTop: 2 }}>{text}</div>
        </div>
      </div>
      {right}
    </div>
  );
}

function IdentitySection({ s, set, disabled }) {
  return (
    <>
      <SectionIntro icon="store" title="Pharmacy identity" text="The legal and customer-facing details for this pharmacy tenant." />
      <div className="settings-form-grid">
        <Field label="Pharmacy name *" value={s.name} onChange={(e) => set('name', e.target.value)} readOnly={disabled} />
        <Field label="Main branch name *" value={s.branchName} onChange={(e) => set('branchName', e.target.value)} readOnly={disabled} hint="Multi-branch management arrives in its own later feature wave." />
        <Field label="Pharmacy licence / registration *" value={s.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} readOnly={disabled} placeholder="e.g. MOH-PH-0000" />
        <Field label="Contact phone *" value={s.phone} onChange={(e) => set('phone', e.target.value)} readOnly={disabled} placeholder="+962 ..." />
        <Field label="Business email" type="email" value={s.email} onChange={(e) => set('email', e.target.value)} readOnly={disabled} placeholder="pharmacy@example.com" />
        <Field label="Street address *" value={s.address} onChange={(e) => set('address', e.target.value)} readOnly={disabled} placeholder="Building, street and district" />
        <Field label="City *" value={s.city} onChange={(e) => set('city', e.target.value)} readOnly={disabled} />
        <Field label="Country *" value={s.country} onChange={(e) => set('country', e.target.value)} readOnly={disabled} />
      </div>
    </>
  );
}

function RegionalSection({ s, set, disabled }) {
  return (
    <>
      <SectionIntro icon="settings" title="Regional defaults" text="Jordan-first operating preferences for dates, money and language." right={<Chip color={g.cyan}>Frankfurt data region</Chip>} />
      <div className="settings-form-grid">
        <SelectField label="Interface language preference" value={s.language} onChange={(e) => set('language', e.target.value)} disabled={disabled} hint="Saved now. Full Arabic translation and RTL activation remain a dedicated Act 2 localization wave.">
          <option value="en">English</option>
          <option value="ar">العربية (preference)</option>
        </SelectField>
        <SelectField label="Operating currency" value={s.currency} onChange={(e) => set('currency', e.target.value)} disabled={disabled} hint="Current RX totals are optimized for Jordanian dinar.">
          <option value="JOD">JOD · Jordanian dinar</option>
        </SelectField>
        <SelectField label="Timezone" value={s.timezone} onChange={(e) => set('timezone', e.target.value)} disabled={disabled}>
          <option value="Asia/Amman">Asia/Amman</option>
          <option value="Asia/Riyadh">Asia/Riyadh</option>
          <option value="Asia/Dubai">Asia/Dubai</option>
        </SelectField>
        <SelectField label="Date format" value={s.dateFormat} onChange={(e) => set('dateFormat', e.target.value)} disabled={disabled}>
          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
        </SelectField>
      </div>
      <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 12, color: g.dim, background: tint(g.cyan, 0.07), border: `1px solid ${tint(g.cyan, 0.22)}`, fontSize: 11.5, lineHeight: 1.5 }}>
        <b style={{ color: g.cyan }}>Data location:</b> pharmacy information remains in the existing Supabase Frankfurt project ({s.region}). Changing interface preferences does not move data between regions.
      </div>
    </>
  );
}

function CheckoutSection({ s, set, disabled }) {
  const togglePayment = (method) => {
    const next = s.paymentMethods.includes(method)
      ? s.paymentMethods.filter((m) => m !== method)
      : [...s.paymentMethods, method];
    set('paymentMethods', next);
  };
  return (
    <>
      <SectionIntro icon="credit-card" title="Checkout defaults" text="Choose how the POS records payment and tax information." />
      <ToggleRow icon="receipt" title="Tax calculation" text="Apply the configured percentage to eligible checkout totals." checked={s.taxEnabled} onChange={(v) => set('taxEnabled', v)} disabled={disabled} />
      {s.taxEnabled && (
        <div className="settings-form-grid" style={{ marginTop: 12 }}>
          <Field label="Tax rate (%) *" type="number" min="0" max="100" step="0.01" value={s.taxRate} onChange={(e) => set('taxRate', Number(e.target.value))} readOnly={disabled} />
          <Field label="Tax identification number *" value={s.taxNumber} onChange={(e) => set('taxNumber', e.target.value)} readOnly={disabled} />
        </div>
      )}
      <div style={{ marginTop: 18, fontSize: 11.5, color: g.dim, fontWeight: 700 }}>Accepted payment methods *</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {PAYMENT_METHODS.map((method) => {
          const on = s.paymentMethods.includes(method);
          return (
            <button key={method} type="button" disabled={disabled} onClick={() => togglePayment(method)} className="clk" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 12px', borderRadius: 11, color: on ? g.ink : g.dim, background: on ? g.gCyan : g.fill, border: `1px solid ${on ? 'transparent' : g.line}`, fontSize: 12, fontWeight: 700, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.68 : 1 }}>
              <Icon name={on ? 'check' : 'credit-card'} size={14} />{method}
            </button>
          );
        })}
      </div>
    </>
  );
}

function OperationsSection({ s, set, disabled }) {
  return (
    <>
      <SectionIntro icon="workflow" title="Operating defaults" text="Prepare the pharmacy for accountable shifts, delivery and warehouse work." />
      <div style={{ display: 'grid', gap: 10 }}>
        <ToggleRow icon="users" title="Cashier shifts" text="Require staff to open and close a shift before using future drawer reconciliation." checked={s.cashierShiftsEnabled} onChange={(v) => set('cashierShiftsEnabled', v)} disabled={disabled} />
        <ToggleRow icon="truck" title="Delivery service" text="Enable a pharmacy delivery fee and prepare orders for a delivery workflow." checked={s.deliveryEnabled} onChange={(v) => set('deliveryEnabled', v)} disabled={disabled} />
      </div>
      <div className="settings-form-grid" style={{ marginTop: 14 }}>
        <Field label="Primary warehouse name *" value={s.warehouseName} onChange={(e) => set('warehouseName', e.target.value)} readOnly={disabled} />
        <Field label="Default delivery fee (JOD)" type="number" min="0" step="0.05" value={s.deliveryFee} onChange={(e) => set('deliveryFee', Number(e.target.value))} readOnly={disabled || !s.deliveryEnabled} hint={s.deliveryEnabled ? 'Applied as the default; staff can review it before checkout.' : 'Enable delivery service to configure this value.'} />
      </div>
    </>
  );
}

function DocumentsSection({ s, set, disabled }) {
  return (
    <>
      <SectionIntro icon="printer" title="Receipts and labels" text="Configure the customer-facing details that must be visible on printouts." />
      <div className="settings-form-grid">
        <Field label="Receipt header *" value={s.receiptHeader} onChange={(e) => set('receiptHeader', e.target.value)} readOnly={disabled} />
        <Field label="Receipt footer *" value={s.receiptFooter} onChange={(e) => set('receiptFooter', e.target.value)} readOnly={disabled} />
      </div>
      <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
        <ToggleRow icon="receipt" title="Show tax number on receipt" text="Displays the configured tax identifier when tax is enabled." checked={s.receiptShowTax} onChange={(v) => set('receiptShowTax', v)} disabled={disabled} />
        <ToggleRow icon="tag" title="Show selling price on medicine label" text="Print the configured selling price for staff and customer confirmation." checked={s.labelShowPrice} onChange={(v) => set('labelShowPrice', v)} disabled={disabled} />
        <ToggleRow icon="clock" title="Show expiry on medicine label" text="Keeps expiry visibility close to the dispensing workflow." checked={s.labelShowExpiry} onChange={(v) => set('labelShowExpiry', v)} disabled={disabled} />
      </div>
      <div style={{ marginTop: 16, padding: 16, borderRadius: 14, background: g.panelSolid, border: `1px dashed ${tint(g.violet, 0.5)}`, maxWidth: 440 }}>
        <div style={{ fontSize: 9.5, letterSpacing: 1.5, color: g.faint, fontWeight: 800 }}>RECEIPT PREVIEW</div>
        <div className="orb" style={{ fontSize: 14, color: g.head, fontWeight: 800, marginTop: 8 }}>{s.receiptHeader || s.name || 'Pharmacy name'}</div>
        <div style={{ fontSize: 10.5, color: g.dim, marginTop: 4 }}>{s.branchName} · {s.phone || 'contact phone'}</div>
        <div style={{ height: 1, background: g.line, margin: '11px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: g.text }}><span>Example medicine</span><b>JD 1.40</b></div>
        {s.receiptShowTax && s.taxEnabled && <div style={{ fontSize: 10, color: g.faint, marginTop: 5 }}>Tax no. {s.taxNumber || '—'}</div>}
        <div style={{ height: 1, background: g.line, margin: '11px 0' }} />
        <div style={{ fontSize: 10.5, color: g.dim, textAlign: 'center' }}>{s.receiptFooter || 'Receipt footer'}</div>
      </div>
    </>
  );
}

function StockSection({ s, set, disabled }) {
  const invalid = Number(s.expiryCriticalDays) > Number(s.expiryWarningDays);
  return (
    <>
      <SectionIntro icon="boxes" title="Stock safety" text="Set deterministic rules for expiry and replenishment—no AI required." right={<Chip color={g.green} icon="shield-check">Safety defaults</Chip>} />
      <div style={{ display: 'grid', gap: 10 }}>
        <ToggleRow icon="arrow-right-left" title="FEFO picking" text="Use First-Expiry-First-Out as the preferred stock selection rule." checked={s.fefoEnabled} onChange={(v) => set('fefoEnabled', v)} disabled={disabled} />
        <ToggleRow icon="triangle-alert" title="Low-stock alerts" text="Show products below their configured minimum on the dashboard and inventory screen." checked={s.lowStockAlerts} onChange={(v) => set('lowStockAlerts', v)} disabled={disabled} />
      </div>
      <div className="settings-form-grid" style={{ marginTop: 14 }}>
        <Field label="Near-expiry warning (days) *" type="number" min="1" value={s.expiryWarningDays} onChange={(e) => set('expiryWarningDays', Number(e.target.value))} readOnly={disabled} hint="Batches inside this window enter Expiry Watch." />
        <Field label="Critical-expiry warning (days) *" type="number" min="1" value={s.expiryCriticalDays} onChange={(e) => set('expiryCriticalDays', Number(e.target.value))} readOnly={disabled} hint="Must be equal to or shorter than the near-expiry window." />
      </div>
      {invalid && <div style={{ marginTop: 10, fontSize: 11.5, color: g.red, fontWeight: 700 }}>Critical-expiry days cannot be greater than near-expiry days.</div>}
      <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 9 }}>
        <div style={{ padding: 12, borderRadius: 12, background: tint(g.amber, 0.09), border: `1px solid ${tint(g.amber, 0.3)}` }}><div style={{ fontSize: 10, color: g.amber, fontWeight: 800 }}>NEAR EXPIRY</div><div style={{ fontSize: 18, color: g.head, fontWeight: 800, marginTop: 3 }}>{s.expiryWarningDays} days</div></div>
        <div style={{ padding: 12, borderRadius: 12, background: tint(g.red, 0.09), border: `1px solid ${tint(g.red, 0.3)}` }}><div style={{ fontSize: 10, color: g.red, fontWeight: 800 }}>CRITICAL</div><div style={{ fontSize: 18, color: g.head, fontWeight: 800, marginTop: 3 }}>{s.expiryCriticalDays} days</div></div>
        <div style={{ padding: 12, borderRadius: 12, background: tint(g.green, 0.09), border: `1px solid ${tint(g.green, 0.3)}` }}><div style={{ fontSize: 10, color: g.green, fontWeight: 800 }}>PICKING RULE</div><div style={{ fontSize: 18, color: g.head, fontWeight: 800, marginTop: 3 }}>{s.fefoEnabled ? 'FEFO' : 'Manual'}</div></div>
      </div>
    </>
  );
}

function validateStep(step, s) {
  if (step === 'identity' && (!s.name.trim() || !s.branchName.trim() || !s.licenseNumber.trim() || !s.phone.trim() || !s.address.trim() || !s.city.trim() || !s.country.trim())) return 'Complete every required pharmacy identity field.';
  if (step === 'checkout' && (!s.paymentMethods.length || (s.taxEnabled && (!s.taxNumber.trim() || Number(s.taxRate) <= 0)))) return 'Choose a payment method and complete the enabled tax details.';
  if (step === 'operations' && (!s.warehouseName.trim() || (s.deliveryEnabled && Number(s.deliveryFee) < 0))) return 'Add the primary warehouse and a valid delivery fee.';
  if (step === 'documents' && (!s.receiptHeader.trim() || !s.receiptFooter.trim())) return 'Add both the receipt header and footer.';
  if (step === 'stock' && (Number(s.expiryCriticalDays) <= 0 || Number(s.expiryWarningDays) < Number(s.expiryCriticalDays))) return 'Use valid expiry windows: critical must not exceed near-expiry.';
  return '';
}

function StepRail({ active, completed, onSelect }) {
  return (
    <Card style={{ padding: 12 }}>
      <div style={{ fontSize: 10, letterSpacing: 1.6, color: g.faint, fontWeight: 800, padding: '4px 7px 10px' }}>SETUP STATIONS</div>
      <div style={{ display: 'grid', gap: 7 }}>
        {STEPS.map((step) => {
          const on = step.id === active;
          const done = completed.includes(step.id);
          return (
            <button key={step.id} type="button" onClick={() => onSelect(step.id)} className="clk settings-step" style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 11px', textAlign: 'left', borderRadius: 12, color: g.text, background: on ? tint(g.violet, 0.14) : 'transparent', border: `1px solid ${on ? tint(g.violet, 0.45) : 'transparent'}`, cursor: 'pointer' }}>
              <span style={{ width: 31, height: 31, borderRadius: 9, display: 'grid', placeItems: 'center', color: done ? g.ink : on ? g.violet : g.faint, background: done ? g.gTeal : on ? tint(g.violet, 0.12) : g.fill, flexShrink: 0 }}><Icon name={done ? 'check' : step.icon} size={15} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 12.5, fontWeight: 800, color: on ? g.head : g.text }}>{step.no} · {step.label}</span><span style={{ display: 'block', fontSize: 10, color: g.faint, marginTop: 1 }}>{step.sub}</span></span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function activeSection(active, props) {
  if (active === 'identity') return <IdentitySection {...props} />;
  if (active === 'regional') return <RegionalSection {...props} />;
  if (active === 'checkout') return <CheckoutSection {...props} />;
  if (active === 'operations') return <OperationsSection {...props} />;
  if (active === 'documents') return <DocumentsSection {...props} />;
  return <StockSection {...props} />;
}

export default function Settings({ session }) {
  const { data, setData, loading, error, retry } = useLoad(loadPharmacySetup, null);
  const [active, setActive] = useState(STEPS[0].id);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState('');
  const isOwner = session?.role === 'owner';
  const settings = data?.settings ?? DEFAULT_PHARMACY_SETTINGS;
  const completed = settings.completedSteps ?? [];
  const progress = Math.round((completed.length / STEPS.length) * 100);
  const currentIndex = STEPS.findIndex((step) => step.id === active);
  const current = STEPS[currentIndex];

  const set = (key, value) => {
    if (!isOwner) return;
    setData((prev) => ({ ...prev, settings: { ...prev.settings, [key]: value } }));
    setDirty(true);
  };

  const saveAndContinue = async () => {
    const invalid = validateStep(active, settings);
    if (invalid) { setToast(invalid); return; }
    const nextSettings = {
      ...settings,
      completedSteps: completed.includes(active) ? completed : [...completed, active],
    };
    setSaving(true);
    try {
      const result = await persistPharmacySetup(nextSettings, data.schemaReady);
      setData(result);
      setDirty(false);
      setToast(result.schemaReady ? 'Settings saved to the live pharmacy record.' : 'Saved as a device draft · apply migration 0016 to enable pharmacy-wide sync.');
      if (currentIndex < STEPS.length - 1) setActive(STEPS[currentIndex + 1].id);
    } catch (e) {
      console.error('save pharmacy settings failed', e);
      setToast(`Could not save settings: ${e.message || 'request failed'}.`);
    } finally {
      setSaving(false);
      setTimeout(() => setToast(''), 4600);
    }
  };

  const discardDraft = async () => {
    setSaving(true);
    try {
      setData(await discardPharmacySetupDraft(settings.id));
      setActive(STEPS[0].id);
      setDirty(false);
      setToast('Device draft discarded. The guided setup is ready to start again.');
    } finally {
      setSaving(false);
      setTimeout(() => setToast(''), 4000);
    }
  };

  if (error) return <RetryNotice message={error} onRetry={retry} />;

  return (
    <>
      <CardHeader
        icon="settings"
        eyebrow="ACT 2 · GUIDED PHARMACY SETUP"
        title="Settings"
        subtitle="Configure how this pharmacy identifies itself, sells, prints and protects stock."
        right={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><Chip color={isOwner ? g.violet : g.faint} icon={isOwner ? 'shield-check' : 'eye'}>{isOwner ? 'Owner managed' : 'Read only'}</Chip>{dirty && <Chip color={g.amber}>Unsaved changes</Chip>}</div>}
      />

      {loading || !data ? (
        <Card><div style={{ padding: 24, color: g.faint, fontSize: 13 }}>Loading pharmacy setup…</div></Card>
      ) : (
        <>
          <Card style={{ marginBottom: 14 }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: g.gPrimary }} />
            <div className="settings-progress-row">
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 10.5, color: g.magenta, letterSpacing: 1.7, fontWeight: 800 }}>PHARMACY READINESS</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 3 }}><span className="orb" style={{ color: g.head, fontSize: 24, fontWeight: 800 }}>{progress}%</span><span style={{ color: g.dim, fontSize: 12 }}>{completed.length} of {STEPS.length} stations reviewed</span></div>
                <div style={{ height: 8, borderRadius: 999, background: g.track, overflow: 'hidden', marginTop: 10 }}><div style={{ width: `${progress}%`, height: '100%', borderRadius: 999, background: progress === 100 ? g.gTeal : g.gPrimary, transition: '0.3s' }} /></div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Chip color={data.schemaReady ? g.green : g.amber} icon={data.schemaReady ? 'database' : 'file-text'}>{data.schemaReady ? 'Pharmacy-wide sync' : 'Device draft · migration 0016 pending'}</Chip>
                {isOwner && !data.schemaReady && completed.length > 0 && <GhostButton icon="repeat" onClick={discardDraft} disabled={saving}>Discard device draft</GhostButton>}
              </div>
            </div>
            {!isOwner && <div style={{ marginTop: 13, padding: '10px 12px', borderRadius: 11, color: g.dim, background: g.fill, border: `1px solid ${g.line}`, fontSize: 11.5 }}>All staff may review these operating defaults. Only the pharmacy Owner can change them; the database enforces that rule.</div>}
            {progress === 100 && <div style={{ marginTop: 13, padding: '10px 12px', borderRadius: 11, color: g.green, background: tint(g.green, 0.08), border: `1px solid ${tint(g.green, 0.28)}`, fontSize: 11.5, fontWeight: 700 }}><Icon name="check" size={13} style={{ verticalAlign: -2, marginRight: 6 }} />Guided pharmacy setup is complete. You can revisit any station whenever operating details change.</div>}
          </Card>

          <div className="settings-layout">
            <StepRail active={active} completed={completed} onSelect={setActive} />
            <Card>
              {activeSection(active, { s: settings, set, disabled: !isOwner })}
              <div className="settings-actions">
                <div>{currentIndex > 0 && <GhostButton icon="chevron-left" onClick={() => setActive(STEPS[currentIndex - 1].id)}>Previous station</GhostButton>}</div>
                {isOwner ? (
                  <PrimaryButton icon={currentIndex === STEPS.length - 1 ? 'check' : 'arrow-right'} onClick={saveAndContinue} disabled={saving}>{saving ? 'Saving…' : currentIndex === STEPS.length - 1 ? 'Save & finish setup' : `Save ${current.no} & continue`}</PrimaryButton>
                ) : (
                  currentIndex < STEPS.length - 1 && <GhostButton icon="arrow-right" onClick={() => setActive(STEPS[currentIndex + 1].id)}>Next station</GhostButton>
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(toast.startsWith('Could not') || toast.startsWith('Complete') || toast.startsWith('Choose') || toast.startsWith('Add') || toast.startsWith('Use') ? g.red : g.green, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '92vw' }}>
          <Icon name={toast.startsWith('Could not') ? 'alert-circle' : 'check'} size={16} style={{ color: toast.startsWith('Could not') ? g.red : g.green }} />{toast}
        </div>
      )}
    </>
  );
}
