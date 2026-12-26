import { useEffect, useMemo, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { SEV_COLOR, typeGrad, pregColor } from '../../data/drugs.js';
import { patientLabel } from '../../data/patients.js';
import { canOverrideSafety } from '../../data/perms.js';
import { analyze, blockReasons, FOOD_LEVEL_COLOR } from '../../lib/safety.js';
import { recordAudit } from '../../lib/audit.js';
import { listDrugs, listPatients, createPatient, createSale, completeSaleRpc, isMissingRpc } from '../../lib/db.js';
import { refreshInventory } from '../../lib/inventory.js';
import useLoad from '../../lib/useLoad.js';
import DosingSchedule from './DosingSchedule.jsx';

const money = (n) => `JD ${n.toFixed(2)}`;
const fieldStyle = { width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5 };
const labelStyle = { fontSize: 11.5, color: g.dim, fontWeight: 600, marginBottom: 6, letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 6 };

/* ---------------- patient ---------------- */
const splitList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

function NewPatientForm({ onSave }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('Female');
  const [pregnant, setPregnant] = useState(false);
  const [trimester, setTrimester] = useState('1st');
  const [allergies, setAllergies] = useState('');
  const [chronic, setChronic] = useState('');
  const [informed, setInformed] = useState(false);
  const canSave = name.trim() && informed;

  const save = () => {
    if (!canSave) return;
    const id = 'P-N' + Math.floor(1000 + Math.random() * 8999);
    onSave({
      id, name: name.trim(), age: Number(age) || null, sex: sex === 'Female' ? 'F' : 'M',
      pregnant, trimester: pregnant ? trimester : undefined,
      allergies: splitList(allergies), chronic: splitList(chronic), meds: [],
      tier: null, points: 0, insurance: '—', phone: '—', lastVisit: 'Today',
      notes: [`Privacy notice given at intake (GDPR Art. 13) on ${new Date().toLocaleDateString('en-GB')}.`],
      informed: true,
    });
  };

  const inp = { ...fieldStyle };
  return (
    <div style={{ marginTop: 12, padding: 13, borderRadius: 12, background: g.fill, border: `1px dashed ${g.violet}` }}>
      <div style={{ fontSize: 12.5, fontWeight: 800, color: g.head, marginBottom: 9 }}>New patient — pharmacist fills the details</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <input placeholder="Full name *" value={name} onChange={(e) => setName(e.target.value)} style={inp} />
        <input placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} style={inp} />
        <select value={sex} onChange={(e) => setSex(e.target.value)} style={{ ...inp, appearance: 'none' }}><option>Female</option><option>Male</option></select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: g.dim, cursor: 'pointer' }}><input type="checkbox" checked={pregnant} onChange={(e) => setPregnant(e.target.checked)} />Pregnant</label>
          {pregnant && <select value={trimester} onChange={(e) => setTrimester(e.target.value)} style={{ ...inp, padding: '6px 8px', fontSize: 12, width: 'auto', appearance: 'none' }}><option>1st</option><option>2nd</option><option>3rd</option></select>}
        </div>
        <input placeholder="Allergies (comma separated, e.g. Penicillin)" value={allergies} onChange={(e) => setAllergies(e.target.value)} style={{ ...inp, gridColumn: '1 / -1' }} />
        <input placeholder="Chronic conditions (comma separated)" value={chronic} onChange={(e) => setChronic(e.target.value)} style={{ ...inp, gridColumn: '1 / -1' }} />
      </div>
      <div style={{ marginTop: 11, padding: '10px 12px', borderRadius: 10, background: g.fill, border: `1px solid ${g.line}` }}>
        <div style={{ fontSize: 10, letterSpacing: 1, color: g.violet, fontWeight: 800, marginBottom: 5, display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="shield-check" size={12} />PRIVACY NOTICE (GDPR Art. 13)</div>
        <div style={{ fontSize: 11, color: g.dim, lineHeight: 1.5 }}>Therapion processes this patient health data (medications, allergies, conditions, pregnancy status) to dispense safely, under Art. 9(2)(h) (provision of health care). Records are kept per pharmacy law (min. 10 years), never sold, and shared only with the patient insurer and staff on a need-to-know basis. The patient can request a copy or erasure of their data at any time via Data Rights in their profile.</div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 8, fontSize: 11.5, color: g.head, fontWeight: 600, cursor: 'pointer' }}>
          <input type="checkbox" checked={informed} onChange={(e) => setInformed(e.target.checked)} />Patient has been shown / told this privacy notice
        </label>
      </div>
      <div style={{ marginTop: 10 }}>
        <PrimaryButton icon="user-plus" onClick={save} style={{ padding: '8px 14px', fontSize: 12.5, opacity: canSave ? 1 : 0.55, cursor: canSave ? 'pointer' : 'not-allowed' }}>Save patient &amp; run safety</PrimaryButton>
      </div>
    </div>
  );
}

function PatientCard({ patientId, setPatientId, patient, patients, onAddPatient }) {
  return (
    <Card style={{ marginBottom: 14 }}>
      <label style={{ display: 'block' }}>
        <div style={labelStyle}><Icon name="user" size={13} />Patient</div>
        <select value={patientId} onChange={(e) => setPatientId(e.target.value)} style={{ ...fieldStyle, appearance: 'none' }}>
          <option value="">Walk-in (no profile)</option>
          <option value="__new">+ New patient (fill details)</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{patientLabel(p)}</option>)}
        </select>
      </label>
      {patientId === '__new' && <NewPatientForm onSave={onAddPatient} />}
      {patient && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
          {patient.pregnant && <Chip color={g.magenta} icon="baby">Pregnant - {patient.trimester} trimester</Chip>}
          {patient.allergies.map((a) => <Chip key={a} color={g.red} icon="alert-circle">Allergy: {a}</Chip>)}
          {patient.chronic.map((c) => <Chip key={c} color={g.dim}>{c}</Chip>)}
          <Chip color={g.cyan} icon="credit-card">{patient.insurance}</Chip>
        </div>
      )}
    </Card>
  );
}

/* ---------------- basket ---------------- */
function BasketCard({ basket, setQty, removeDrug, addDrug, discount, setDiscount, totals, blocked, canOverride, onComplete, onOverride, drugs, busy }) {
  const [q, setQ] = useState('');
  const results = q.trim()
    ? drugs.filter((d) => `${d.brand} ${d.generic} ${d.barcode}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6)
    : [];
  const add = (d) => { addDrug(d); setQ(''); };

  return (
    <Card variant="kpi">
      <CardHeader icon="shopping-cart" eyebrow={`${basket.length} item${basket.length === 1 ? '' : 's'}`} title="Basket" />
      <label style={{ display: 'block' }}>
        <div style={labelStyle}><Icon name="scan-line" size={13} />Scan barcode or search - Enter adds top hit</div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) add(results[0]); }}
          placeholder="e.g. Ciprobay, Warfarin, 628014..."
          style={fieldStyle}
        />
      </label>
      {results.length > 0 && (
        <div style={{ marginTop: 6, display: 'grid', gap: 4 }}>
          {results.map((d) => (
            <div key={d.id} onClick={() => add(d)} className="clk" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 11px', borderRadius: 10, background: g.fill, border: `1px solid ${g.line}`, cursor: 'pointer' }}>
              <span style={{ fontSize: 12.5, color: g.head, fontWeight: 600 }}>{d.brand} <span style={{ color: g.faint, fontWeight: 400 }}>{d.generic} · {d.strength}</span></span>
              <span style={{ fontSize: 12, color: g.cyan, fontWeight: 700 }}>{money(d.price)}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ height: 1, background: g.lineSoft, margin: '12px 0 4px' }} />

      {basket.length === 0 && <div style={{ fontSize: 12.5, color: g.faint, padding: '10px 0' }}>Basket is empty — search to add items.</div>}
      {basket.map(({ drug, qty }) => (
        <div key={drug.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${g.lineSoft}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{drug.brand} <span style={{ color: g.faint, fontWeight: 500 }}>{drug.strength}</span></div>
            <div style={{ fontSize: 11, color: g.faint }}>{money(drug.price)} each</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => setQty(drug.id, qty - 1)} className="clk" style={stepBtn}>−</button>
            <span style={{ width: 22, textAlign: 'center', fontWeight: 700, color: g.head }}>{qty}</span>
            <button onClick={() => setQty(drug.id, qty + 1)} className="clk" style={stepBtn}>+</button>
          </div>
          <span style={{ width: 70, textAlign: 'right', fontWeight: 700, color: g.cyan }}>{money(drug.price * qty)}</span>
          <button onClick={() => removeDrug(drug.id)} className="clk" title="Remove" style={{ background: 'transparent', border: 'none', color: g.faint, cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Icon name="trash" size={15} /></button>
        </div>
      ))}

      {basket.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10.5, letterSpacing: 1.2, color: g.faint, fontWeight: 800 }}>DISCOUNT</span>
            {[10, 20, 30].map((p) => {
              const on = discount === p;
              return (
                <span key={p} onClick={() => setDiscount(on ? 0 : p)} className="clk" style={{ padding: '5px 12px', borderRadius: 9, fontSize: 11.5, fontWeight: 800, cursor: 'pointer', border: `1px solid ${on ? g.violet : g.line}`, color: on ? g.ink : g.dim, background: on ? g.violet : g.fill }}>{p}%</span>
              );
            })}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <input type="number" min="0" max="100" placeholder="%" value={discount || ''} onChange={(e) => setDiscount(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} style={{ width: 62, padding: '5px 8px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 11.5 }} />
              <span style={{ fontSize: 11.5, color: g.faint, fontWeight: 800 }}>%</span>
            </span>
          </div>
          <Row label="Subtotal" value={money(totals.subtotal)} />
          {discount > 0 && <Row label={`Discount (${discount}%)`} value={`- ${money(totals.discountAmt)}`} valueColor={g.amber} />}
          <Row label="Est. margin" value={money(totals.margin)} valueColor={g.teal} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: `1px solid ${g.line}` }}>
            <span style={{ fontSize: 15, color: g.head }}>TOTAL</span>
            <span style={{ fontSize: 22, fontWeight: 800, color: g.head }}>{money(totals.total)}</span>
          </div>

          {blocked && canOverride ? (
            <button className="clk" style={{ ...blockedBtn }} onClick={onOverride}>
              <Icon name="shield-alert" size={16} />Red warning — give a reason to continue
            </button>
          ) : blocked ? (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 14, padding: '11px 14px', borderRadius: 12, background: tint(g.red, 0.1), border: `1px solid ${tint(g.red, 0.4)}`, color: g.text, fontSize: 12.5, lineHeight: 1.45 }}>
              <Icon name="shield-alert" size={18} style={{ color: g.red, flexShrink: 0 }} />
              <span><b style={{ color: g.red }}>Sale stopped by a red warning.</b> Only the owner or a pharmacist can continue it, from their own login.</span>
            </div>
          ) : (
            <PrimaryButton icon="check" full onClick={() => onComplete(false)} disabled={busy} style={{ marginTop: 14 }}>{busy ? 'Dispensing…' : 'Complete dispense'}</PrimaryButton>
          )}
        </div>
      )}
    </Card>
  );
}
const stepBtn = { width: 26, height: 26, borderRadius: 8, border: `1px solid ${g.line}`, background: g.fill, color: g.head, cursor: 'pointer', fontSize: 16, lineHeight: 1 };
const blockedBtn = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '11px 18px', borderRadius: 12, fontWeight: 700, fontSize: 13.5, color: g.ink, background: g.gHot, border: 'none', cursor: 'pointer', boxShadow: '0 8px 22px -10px rgba(155,92,255,0.5)', width: '100%', marginTop: 14 };
function Row({ label, value, valueColor = g.text }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0', color: g.dim }}>
      <span>{label}</span><span style={{ fontWeight: 700, color: valueColor }}>{value}</span>
    </div>
  );
}

/* ---------------- clinical window ---------------- */
function AlertCard({ color = g.red, icon, title, children }) {
  return (
    <div style={{ marginBottom: 14, borderRadius: 16, padding: 15, position: 'relative', overflow: 'hidden', background: `linear-gradient(135deg, ${tint(color, 0.11)}, ${tint(color, 0.03)})`, border: `1px solid ${tint(color, 0.4)}`, boxShadow: `0 0 30px -10px ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 7 }}>
        <div style={{ width: 30, height: 30, borderRadius: 9, background: color, display: 'grid', placeItems: 'center', color: g.ink }}><Icon name={icon} size={16} /></div>
        <span style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: 1, color }}>{title}</span>
      </div>
      <div style={{ fontSize: 13, color: g.text, lineHeight: 1.5 }}>{children}</div>
    </div>
  );
}
function AlertRow({ children }) {
  return <div style={{ padding: '8px 11px', borderRadius: 10, background: tint(g.red, 0.1), border: `1px solid ${tint(g.red, 0.333)}` }}>{children}</div>;
}
function Mini({ icon, label, color, children }) {
  return (
    <div style={{ padding: '8px 10px', borderRadius: 10, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: g.faint, fontSize: 10.5, fontWeight: 700, marginBottom: 3 }}><Icon name={icon} size={12} />{label}</div>
      <div style={{ color: color || g.text, fontSize: 11.5, lineHeight: 1.35 }}>{children}</div>
    </div>
  );
}
function CounselCard({ drug }) {
  return (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div style={{ width: 34, height: 34, borderRadius: 12, background: typeGrad(drug.type), display: 'grid', placeItems: 'center', color: g.ink, boxShadow: '0 8px 22px -8px rgba(155,92,255,0.6)', flexShrink: 0 }}><Icon name="pill" size={17} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: g.head }}>{drug.brand} {drug.strength}</div>
          <div style={{ fontSize: 11.5, color: g.faint }}>{drug.generic} - {drug.klass}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: g.cyan }}>{money(drug.price)}</div>
          <div style={{ fontSize: 10.5, color: g.faint }}>shelf {drug.shelfQty} - WH {drug.whQty}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Mini icon="syringe" label="DOSE">{drug.dosing}</Mini>
        <Mini icon="utensils" label="FOOD" color={g.amber}>{drug.food}</Mini>
        <Mini icon="clock" label="TIMING">{drug.timing}</Mini>
        <Mini icon="baby" label="PREGNANCY" color={pregColor(drug.preg)}>{drug.preg}</Mini>
      </div>
      <div style={{ fontSize: 10.5, letterSpacing: 1, color: g.faint, fontWeight: 800, margin: '10px 0 6px' }}>SIDE EFFECTS</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {drug.sideEffects.map((s) => <Chip key={s} color={g.coral}>{s}</Chip>)}
      </div>
    </Card>
  );
}
function EngineCard({ icon, eyebrow, title, badge, badgeColor, children }) {
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHeader icon={icon} eyebrow={eyebrow} title={title} right={<Chip color={badgeColor}>{badge}</Chip>} />
      {children}
    </Card>
  );
}

function ClinicalWindow({ patient, basket, analysis }) {
  return (
    <div>
      <Card variant="kpi" style={{ marginBottom: 14, border: `1px solid ${tint(g.violet, 0.333)}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: g.gPrimary, display: 'grid', placeItems: 'center', color: g.ink, boxShadow: '0 8px 22px -8px rgba(155,92,255,0.6)', flexShrink: 0 }}><Icon name="brain" size={20} /></div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: g.head }}>Rx AI Clinical Window</div>
            <div style={{ fontSize: 11, color: g.dim }}>Real-time safety &amp; counseling intelligence</div>
          </div>
          <span style={{ marginLeft: 'auto', width: 9, height: 9, borderRadius: '50%', background: g.green, boxShadow: `0 0 10px ${g.green}` }} />
        </div>
      </Card>

      {basket.length === 0 && (
        <Card><div style={{ fontSize: 12.5, color: g.faint, padding: '6px 0' }}>Add items to the basket to run live drug–drug, food–drug, allergy and pregnancy checks.</div></Card>
      )}

      {analysis.pregnancy.length > 0 && (
        <AlertCard icon="baby" title="PREGNANCY CONTRAINDICATION">
          {patient.name} is {patient.trimester} trimester pregnant. The following are unsafe for the fetus:
          <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
            {analysis.pregnancy.map((x) => (
              <AlertRow key={x.drug.id}>
                <b style={{ color: g.head }}>{x.drug.brand} ({x.drug.generic})</b> - {x.drug.preg}
                <div style={{ color: g.dim, fontSize: 12, marginTop: 3 }}>{x.drug.pregnancy}</div>
              </AlertRow>
            ))}
          </div>
        </AlertCard>
      )}

      {analysis.allergy.length > 0 && (
        <AlertCard icon="alert-circle" title="ALLERGY CONTRAINDICATION">
          {patient.name} is allergic to {analysis.allergy[0].allergy}. The following conflict:
          <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
            {analysis.allergy.map((x) => (
              <AlertRow key={x.drug.id}><b style={{ color: g.head }}>{x.drug.brand}</b> — {x.drug.klass}</AlertRow>
            ))}
          </div>
        </AlertCard>
      )}

      {analysis.expired.length > 0 && (
        <AlertCard icon="triangle-alert" title="EXPIRED STOCK — DO NOT DISPENSE">
          <div style={{ display: 'grid', gap: 6 }}>
            {analysis.expired.map((x) => (
              <AlertRow key={x.drug.id}><b style={{ color: g.head }}>{x.drug.brand}</b> — batch expired {x.drug.expiry}. Quarantine and replace.</AlertRow>
            ))}
          </div>
        </AlertCard>
      )}

      {basket.length > 0 && (
        <EngineCard
          icon="workflow" eyebrow="DDI ENGINE" title="Drug–drug interactions"
          badge={analysis.ddi.length === 0 ? '0 found' : `${analysis.ddi.length} found`}
          badgeColor={analysis.majorDDI.length ? g.red : analysis.ddi.length ? g.amber : g.green}
        >
          {analysis.ddi.length === 0 ? (
            <div style={{ fontSize: 12.5, color: g.dim }}>No interactions detected across basket and patient home meds.</div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {analysis.ddi.map((d, i) => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <Chip color={SEV_COLOR[d.sev]}>{d.sev}</Chip>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{d.a} ↔ {d.b}</span>
                    {d.home && <span style={{ fontSize: 10.5, color: g.faint }}>home med</span>}
                  </div>
                  <div style={{ fontSize: 12, color: g.dim }}>{d.text}</div>
                </div>
              ))}
            </div>
          )}
        </EngineCard>
      )}

      {basket.length > 0 && (
        <EngineCard
          icon="utensils" eyebrow="FDI ENGINE" title="Food–drug interactions"
          badge={analysis.fdi.length === 0 ? '0 to counsel' : `${analysis.fdi.length} to counsel`}
          badgeColor={analysis.fdi.length ? g.red : g.green}
        >
          {analysis.fdi.length === 0 ? (
            <div style={{ fontSize: 12.5, color: g.dim }}>No food–drug timing concerns in this basket.</div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {analysis.fdi.map((x, i) => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ padding: '3px 10px', fontSize: 11.5, fontWeight: 700, color: g.ink, background: FOOD_LEVEL_COLOR[x.flag.level], borderRadius: 999 }}>{x.flag.label}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{x.drug.brand} ↔ food</span>
                  </div>
                  <div style={{ fontSize: 12, color: g.dim }}>{x.drug.food}</div>
                </div>
              ))}
            </div>
          )}
        </EngineCard>
      )}

      {basket.map(({ drug }) => <CounselCard key={drug.id} drug={drug} />)}
    </div>
  );
}

/* ---------------- override modal ---------------- */
function OverrideModal({ reasons, onCancel, onConfirm, busy }) {
  const [reason, setReason] = useState('');
  return (
    <div onClick={onCancel} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.6)', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass" style={{ width: 'min(480px, 95vw)', borderRadius: 18, padding: 22, boxShadow: '0 0 0 1px rgba(255,77,109,0.3), 0 24px 60px -20px rgba(0,0,0,0.8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: g.gHot, display: 'grid', placeItems: 'center', color: g.ink }}><Icon name="shield-alert" size={18} /></div>
          <div style={{ fontSize: 16, fontWeight: 800, color: g.head }}>Override safety block</div>
        </div>
        <div style={{ fontSize: 12.5, color: g.dim, marginBottom: 8 }}>You are dispensing despite {reasons.length} active alert{reasons.length === 1 ? '' : 's'}:</div>
        <div style={{ display: 'grid', gap: 5, marginBottom: 12 }}>
          {reasons.map((r, i) => <div key={i} style={{ fontSize: 12, color: g.red, padding: '6px 10px', borderRadius: 8, background: tint(g.red, 0.1), border: `1px solid ${tint(g.red, 0.3)}` }}>{r}</div>)}
        </div>
        <div style={labelStyle}>Justification (required)</div>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Clinical rationale for overriding the block…" style={{ ...fieldStyle, resize: 'vertical' }} />
        <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
          <GhostButton icon="x" onClick={onCancel}>Cancel</GhostButton>
          <PrimaryButton icon="shield-check" disabled={busy} onClick={() => reason.trim() && onConfirm(reason.trim())} style={{ background: g.gHot, opacity: reason.trim() && !busy ? 1 : 0.5 }}>{busy ? 'Dispensing…' : 'Dispense with override'}</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

/* ---------------- screen ---------------- */
export default function POS({ session }) {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(''); // walk-in by default
  const { data: drugs, error: drugsError, retry: loadDrugs } = useLoad(listDrugs, []);
  const [basket, setBasket] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [override, setOverride] = useState(false);
  const [serverAlerts, setServerAlerts] = useState(null); // { basket, patientId, alerts } from a refused sale
  const [dispensing, setDispensing] = useState(false);
  const [toast, setToast] = useState(null); // { msg, danger }
  const flash = (msg, danger = false) => setToast({ msg, danger });

  useEffect(() => { listPatients().then(setPatients).catch((e) => console.error('listPatients failed', e)); }, []);

  const patient = patients.find((p) => p.id === patientId) || null;
  const analysis = useMemo(() => analyze(patient, basket), [patient, basket]);
  const canOverride = canOverrideSafety(session?.role);
  // the server's list counts only for the exact basket it was given; any change is checked again
  const redAlerts = serverAlerts?.basket === basket && serverAlerts.patientId === patientId ? serverAlerts.alerts : blockReasons(analysis);

  const addPatient = async (p) => {
    let saved;
    try {
      saved = await createPatient(p); // real persistence (returns the mapped DB row)
    } catch (e) {
      console.error('createPatient failed', e);
      flash(`Could not save ${p.name}: ${e.message || 'request failed'}.`, true);
      return;
    }
    setPatients((list) => [...list, saved]);
    setPatientId(saved.id);
    recordAudit({ act: 'New patient intake (Art. 13)', risk: 'ok', detail: `${saved.name} · ${saved.id} · privacy notice given` });
    flash(`New patient ${saved.name} added · safety engine live.`);
  };

  const totals = useMemo(() => {
    const subtotal = basket.reduce((s, b) => s + b.drug.price * b.qty, 0);
    const gross = basket.reduce((s, b) => s + (b.drug.price - b.drug.cost) * b.qty, 0);
    const discountAmt = subtotal * (discount / 100);
    return { subtotal, discountAmt, total: subtotal - discountAmt, margin: gross - discountAmt };
  }, [basket, discount]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  const addDrug = (d) => setBasket((b) => b.find((x) => x.drug.id === d.id) ? b.map((x) => x.drug.id === d.id ? { ...x, qty: x.qty + 1 } : x) : [...b, { drug: d, qty: 1 }]);
  const setQty = (id, qty) => setBasket((b) => qty <= 0 ? b.filter((x) => x.drug.id !== id) : b.map((x) => x.drug.id === id ? { ...x, qty } : x));
  const removeDrug = (id) => setBasket((b) => b.filter((x) => x.drug.id !== id));

  // Dispense = one atomic server call (complete_sale RPC): stock check + sale +
  // shelf decrement + movement + audit. On failure the basket is KEPT and the
  // reason shown. Until migration 0013 is applied, falls back to the legacy
  // non-atomic path so the counter keeps working.
  const complete = async (isOverride, reason = '') => {
    if (dispensing || basket.length === 0) return;
    const tx = 'TX-' + Math.floor(10000 + Math.random() * 89999);
    const patientLabel = patient ? patient.name : 'Walk-in (no profile)';
    const payment = patient?.insurance && patient.insurance !== '—' ? `Insurance · ${patient.insurance}` : 'Cash';
    const alerts = isOverride ? redAlerts : null;
    const itemWord = `${basket.length} item${basket.length === 1 ? '' : 's'}`;
    setDispensing(true);
    try {
      let legacy = false;
      let r;
      try {
        r = await completeSaleRpc({
          tx, patientId: patient?.id ?? null, patientLabel, discountPct: discount, payment,
          items: basket.map((b) => ({ drug_id: b.drug.id, qty: b.qty })),
          override: isOverride, reason: reason || null, alerts,
        });
      } catch (e) {
        if (!isMissingRpc(e)) throw e;
        legacy = true; // 0013 not applied yet — sale + client audit, no stock decrement
        await createSale({
          tx, patientId: patient?.id ?? null, status: 'Completed', discountPct: discount,
          subtotal: totals.subtotal, total: totals.total, profit: totals.margin, payment,
          items: basket.map((b) => ({ drugId: b.drug.id, qty: b.qty, unitPrice: b.drug.price, lineTotal: b.drug.price * b.qty })),
        });
        recordAudit({
          act: isOverride ? 'Override dispense' : 'Dispense', risk: isOverride ? 'crit' : 'ok',
          patient: patientLabel, items: basket.length, total: totals.total, tx,
          reason: reason || undefined, alerts: alerts || undefined,
        });
        r = { ok: true };
      }
      if (r?.blocked) { setServerAlerts({ basket, patientId, alerts: r.alerts }); setOverride(canOverride); }
      if (!r?.ok) { flash(`Not dispensed — ${r?.msg || 'the sale was rejected.'}`, true); return; }
      flash(`Dispensed · ${tx} · ${itemWord} · ${money(totals.total)}${legacy ? ' — apply migration 0013 so dispensing also moves shelf stock' : ' · stock + audit updated'}`, legacy);
      setBasket([]); setDiscount(0); setOverride(false);
      loadDrugs(); // refresh the shelf quantities shown in POS
      refreshInventory(); // and the shared catalog store (Inventory screen, Dashboard alerts)
    } catch (e) {
      console.error('dispense failed', e);
      flash(`Not dispensed — ${e.message || 'request failed'}. The basket was kept.`, true);
    } finally {
      setDispensing(false);
    }
  };

  return (
    <>
      <CardHeader icon="scan-line" eyebrow="DISPENSING" title="Point of Sale + Rx AI" right={<Chip color={g.violet} icon="cpu">Clinical AI live-checking every item</Chip>} />
      <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 14, alignItems: 'start' }} className="pos-2col">
        <div>
          {drugsError && <RetryNotice message={drugsError} onRetry={loadDrugs} style={{ marginBottom: 14 }} />}
          <PatientCard patientId={patientId} setPatientId={setPatientId} patient={patient} patients={patients} onAddPatient={addPatient} />
          <BasketCard
            basket={basket} setQty={setQty} removeDrug={removeDrug} addDrug={addDrug}
            discount={discount} setDiscount={setDiscount} totals={totals} blocked={redAlerts.length > 0} canOverride={canOverride}
            onComplete={complete} onOverride={() => setOverride(true)} drugs={drugs} busy={dispensing}
          />
        </div>
        <ClinicalWindow patient={patient} basket={basket} analysis={analysis} />
      </div>

      {basket.length > 0 && <DosingSchedule basket={basket} patient={patient} />}

      {override && <OverrideModal reasons={redAlerts} onCancel={() => setOverride(false)} onConfirm={(r) => complete(true, r)} busy={dispensing} />}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(toast.danger ? g.red : g.green, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name={toast.danger ? 'triangle-alert' : 'check'} size={16} style={{ color: toast.danger ? g.red : g.green }} />{toast.msg}
        </div>
      )}
    </>
  );
}
