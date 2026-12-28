import { useEffect, useMemo, useRef, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { SEV_COLOR, typeGrad, pregColor } from '../../data/drugs.js';
import { patientLabel } from '../../data/patients.js';
import { canOverrideSafety } from '../../data/perms.js';
import { analyze, redWarnings, FOOD_LEVEL_COLOR } from '../../lib/safety.js';
import { recordAudit } from '../../lib/audit.js';
import { listDrugs, listPatients, createPatient, createSale, completeSaleRpc, isMissingRpc, listHeldSales, holdSale, closeHeldSale, recordRedRemoval, listAnswersDue, answerRedWarning, setPatientAllergies } from '../../lib/db.js';
import { takeFirst } from '../../lib/batches.js';
import { refreshInventory } from '../../lib/inventory.js';
import useLoad from '../../lib/useLoad.js';
import DosingSchedule from './DosingSchedule.jsx';
import { AllergyCheck, MildReactionNote } from './Allergies.jsx';
import { withReaction } from '../../lib/allergies.js';
import { RedWarningPanel, HeldSalesCard, AnswersDueCard } from './RedWarnings.jsx';

const money = (n) => `JD ${n.toFixed(2)}`;
const fieldStyle = { width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5 };
const labelStyle = { fontSize: 11.5, color: g.dim, fontWeight: 600, marginBottom: 6, letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 6 };

/* ---------------- patient ---------------- */
// what this sale knows about allergies; status: null | 'none' | 'listed' | 'not_asked'
const NOT_ASKED_YET = { status: null, list: [] };
const splitList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

function NewPatientForm({ onSave, drugs }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('Female');
  const [pregnant, setPregnant] = useState(false);
  const [trimester, setTrimester] = useState('1st');
  const [asked, setAsked] = useState(NOT_ASKED_YET);
  const [chronic, setChronic] = useState('');
  const [informed, setInformed] = useState(false);
  const canSave = name.trim() && informed && asked.status;

  const save = () => {
    if (!canSave) return;
    const id = 'P-N' + Math.floor(1000 + Math.random() * 8999);
    onSave({
      id, name: name.trim(), age: Number(age) || null, sex: sex === 'Female' ? 'F' : 'M',
      pregnant, trimester: pregnant ? trimester : undefined,
      allergies: asked.list, allergiesAsked: asked.status !== 'not_asked', chronic: splitList(chronic), meds: [],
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
        <input placeholder="Chronic conditions (comma separated)" value={chronic} onChange={(e) => setChronic(e.target.value)} style={{ ...inp, gridColumn: '1 / -1' }} />
      </div>
      <AllergyCheck {...asked} drugs={drugs} question="Is the patient allergic to any medicine? *" onSave={(status, list) => setAsked({ status, list })} />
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

function PatientCard({ patientId, setPatientId, patient, patients, onAddPatient, drugs, allergyCheck }) {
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
      {patientId === '__new' && <NewPatientForm onSave={onAddPatient} drugs={drugs} />}
      {patientId !== '__new' && allergyCheck}
      {patient && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 11 }}>
          {patient.pregnant && <Chip color={g.magenta} icon="baby">Pregnant - {patient.trimester} trimester</Chip>}
          {patient.chronic.map((c) => <Chip key={c} color={g.dim}>{c}</Chip>)}
          <Chip color={g.cyan} icon="credit-card">{patient.insurance}</Chip>
        </div>
      )}
    </Card>
  );
}

/* ---------------- basket ---------------- */
// Which box to take from the shelf. One batch: a clear cyan line. More than one
// batch: a filled amber box, because the units must come from different boxes.
function BatchNote({ drug, qty }) {
  const take = takeFirst(drug, qty);
  const missing = drug.shelfExpired ? 0 : qty - take.reduce((n, b) => n + b.qty, 0);
  if (take.length === 0 && missing <= 0) return null;
  const many = take.length > 1;
  const color = many || missing > 0 ? g.amber : g.cyan;
  return (
    <div style={{ flexBasis: '100%', borderRadius: 11, overflow: 'hidden', border: `${many ? 2 : 1}px solid ${color}`, background: tint(color, 0.12) }}>
      {many && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', background: color, color: g.ink, fontSize: 13.5, fontWeight: 800 }}>
          <Icon name="boxes" size={17} />Take from {take.length} different batches
        </div>
      )}
      {take.map((b) => (
        <div key={b.batch} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: many ? '8px 12px' : '7px 12px', color: g.head, fontSize: 14 }}>
          {!many && <Icon name="package" size={16} style={{ color }} />}
          {many
            ? <span style={{ minWidth: 34, padding: '2px 9px', borderRadius: 8, background: color, color: g.ink, fontSize: 15, fontWeight: 800, textAlign: 'center' }}>{b.qty}</span>
            : <span style={{ color: g.dim }}>Take batch</span>}
          <b style={{ fontSize: 16, letterSpacing: 0.4 }}>{b.batch}</b>
          <span style={{ marginLeft: 'auto', fontSize: 13, color: g.text }}>exp <b>{b.expiry}</b></span>
        </div>
      ))}
      {missing > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', color: g.head, fontSize: 13, fontWeight: 700 }}>
          <Icon name="triangle-alert" size={16} style={{ color: g.amber }} />{missing} missing on the shelf.{drug.whQty > 0 ? ` ${drug.whQty} in the warehouse: dispatch first.` : ' None in the warehouse.'}
        </div>
      )}
    </div>
  );
}

function BasketCard({ basket, setQty, removeDrug, addDrug, discount, setDiscount, totals, waitingFor, warning, onComplete, drugs, busy }) {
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

      {warning}

      <div style={{ height: 1, background: g.lineSoft, margin: '12px 0 4px' }} />

      {basket.length === 0 && <div style={{ fontSize: 12.5, color: g.faint, padding: '10px 0' }}>Basket is empty — search to add items.</div>}
      {basket.map(({ drug, qty }) => (
        <div key={drug.id} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '10px 0', borderBottom: `1px solid ${g.lineSoft}` }}>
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
          <BatchNote drug={drug} qty={qty} />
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

          {waitingFor
            ? <div style={{ marginTop: 14, fontSize: 12.5, color: g.dim, textAlign: 'center' }}>{waitingFor}</div>
            : <PrimaryButton icon="check" full onClick={onComplete} disabled={busy} style={{ marginTop: 14 }}>{busy ? 'Dispensing…' : 'Complete dispense'}</PrimaryButton>}
        </div>
      )}
    </Card>
  );
}
const stepBtn = { width: 26, height: 26, borderRadius: 8, border: `1px solid ${g.line}`, background: g.fill, color: g.head, cursor: 'pointer', fontSize: 16, lineHeight: 1 };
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
          {patient?.name || 'This person'} is allergic to {[...new Set(analysis.allergy.map((x) => x.allergy))].join(', ')}. The following conflict:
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
              <AlertRow key={x.drug.id}><b style={{ color: g.head }}>{x.drug.brand}</b> — expired {x.drug.shelfExpired}. {x.drug.whQty > 0 ? `${x.drug.whQty} in-date units are in the warehouse: dispatch them to the shelf.` : 'No in-date stock. Write it off in Inventory and receive a new batch.'}</AlertRow>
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

/* ---------------- screen ---------------- */
export default function POS({ session }) {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(''); // walk-in by default
  const { data: drugs, error: drugsError, retry: loadDrugs } = useLoad(listDrugs, []);
  const [basket, setBasket] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [serverFound, setServerFound] = useState(null); // { basket, patientId, warnings } from a refused sale
  const [asked, setAsked] = useState(NOT_ASKED_YET); // the allergy answer, when there is no profile that has it
  const [cleared, setCleared] = useState({}); // answered red warnings: { [text]: { answer, emergency, seconds } }
  const seenAt = useRef({}); // when each red warning first showed, to measure the time to a decision
  const [held, setHeld] = useState(null); // the held sale that is open now
  const { data: heldSales, retry: loadHeld } = useLoad(listHeldSales, []);
  const { data: answersDue, retry: loadDue } = useLoad(listAnswersDue, []);
  const [dispensing, setDispensing] = useState(false);
  const [toast, setToast] = useState(null); // { msg, danger }
  const flash = (msg, danger = false) => setToast({ msg, danger });

  useEffect(() => { listPatients().then(setPatients).catch((e) => console.error('listPatients failed', e)); }, []);

  const patient = patients.find((p) => p.id === patientId) || null;
  // a profile answers for itself once the person was asked (allergiesAsked is undefined without 0019)
  const inProfile = Boolean(patient) && (patient.allergies.length > 0 || patient.allergiesAsked !== false);
  const allergies = inProfile ? patient.allergies : asked.list;
  const mustAsk = !inProfile && !asked.status;
  const analysis = useMemo(() => analyze(patient, basket, allergies), [patient, basket, allergies]);
  // the server's list counts only for the exact basket it was given; any change is checked again
  const warnings = useMemo(
    () => (serverFound?.basket === basket && serverFound.patientId === patientId && serverFound.allergies === allergies ? serverFound.warnings : redWarnings(analysis)),
    [serverFound, basket, patientId, allergies, analysis],
  );
  const openWarnings = warnings.filter((w) => !cleared[w.text]);
  // a warning that went away starts from zero if it comes back
  useEffect(() => { seenAt.current = Object.fromEntries(warnings.map((w) => [w.text, seenAt.current[w.text] ?? Date.now()])); }, [warnings]);
  const secondsSince = (texts) => {
    const first = Math.min(...texts.map((t) => seenAt.current[t] ?? Date.now()));
    return Math.round((Date.now() - first) / 1000);
  };

  // an answer belongs to one patient, so choosing another patient clears it
  const choosePatient = (id) => { setPatientId(id); setAsked(NOT_ASKED_YET); setCleared({}); seenAt.current = {}; };
  // a sale on hold can belong to a patient this user cannot see (delivery staff): the server still checks the profile
  const saleFor = patientId && patientId !== '__new' ? patientId : null;
  const told = inProfile ? {} : { allergyStatus: asked.status, allergies: asked.status === 'listed' ? asked.list : null };
  const saleItems = basket.map((b) => ({ drug_id: b.drug.id, qty: b.qty }));
  const resetSale = () => { setBasket([]); setDiscount(0); setAsked(NOT_ASKED_YET); setCleared({}); setServerFound(null); setHeld(null); seenAt.current = {}; };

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
    choosePatient(saved.id);
    recordAudit({ act: 'New patient intake (Art. 13)', risk: 'ok', detail: `${saved.name} · ${saved.id} · privacy notice given` });
    flash(`New patient ${saved.name} added · safety engine live.`);
  };

  // with a profile the answer is kept there, so it is asked once; "could not ask" counts for this sale only
  const saveAllergies = async (status, list) => {
    if (!patient || status === 'not_asked' || !status) { setAsked({ status, list }); return true; }
    try {
      const r = await setPatientAllergies(patient.id, list);
      if (!r?.ok) { flash(`Not saved — ${r?.msg || 'the request was refused.'}`, true); return false; }
      setPatients((rows) => rows.map((p) => (p.id === patient.id ? { ...p, allergies: r.allergies, allergiesAsked: true } : p)));
      setAsked(NOT_ASKED_YET);
      return true;
    } catch (e) {
      console.error('setPatientAllergies failed', e);
      flash(isMissingRpc(e) ? 'Changing allergies needs migration 0019.' : `Not saved — ${e.message || 'request failed'}.`, true);
      return false;
    }
  };

  // how bad the reaction was, kept with the allergy it is about
  const saveReaction = (names, reaction) => saveAllergies('listed', allergies.map((a) => (names.includes(a) ? withReaction(a, reaction) : a)));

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

  const removeForWarning = (drugId) => {
    const texts = openWarnings.filter((w) => w.drugIds.includes(drugId)).map((w) => w.text);
    // the record must not slow down the counter, so the screen does not wait for it
    recordRedRemoval({ items: saleItems, drugId, patientId: saleFor, seconds: secondsSince(texts), allergies: told.allergies })
      .catch((e) => { if (!isMissingRpc(e)) console.error('recordRedRemoval failed', e); });
    removeDrug(drugId);
  };

  const hold = async ({ label, nextStep }) => {
    if (dispensing) return;
    setDispensing(true);
    try {
      const r = await holdSale({ id: held?.id ?? null, items: saleItems, patientId: saleFor, ...told, label, nextStep, discountPct: discount, seconds: secondsSince(openWarnings.map((w) => w.text)) });
      if (!r?.ok) { flash(`Not held — ${r?.msg || 'the request was refused.'}`, true); return; }
      resetSale(); setPatientId('');
      loadHeld();
      flash(`Sale on hold${label ? ` for ${label}` : ''} · ready for the next patient.`);
    } catch (e) {
      console.error('holdSale failed', e);
      flash(isMissingRpc(e) ? 'Holding a sale needs migration 0017. The basket was kept.' : `Not held — ${e.message || 'request failed'}. The basket was kept.`, true);
    } finally {
      setDispensing(false);
    }
  };

  const openHeld = (h) => {
    if (basket.length > 0) { flash('Finish, hold or empty the current basket first.', true); return; }
    const lines = h.items.map((it) => ({ drug: drugs.find((d) => d.id === it.drug_id), qty: it.qty })).filter((l) => l.drug);
    resetSale();
    setPatientId(h.patientId || ''); setBasket(lines); setDiscount(h.discount); setHeld(h);
    if (h.allergyStatus) setAsked({ status: h.allergyStatus, list: h.allergies });
  };

  const cancelHeld = async (h) => {
    try {
      await closeHeldSale(h.id, true);
      flash('The held sale was cancelled.');
    } catch (e) {
      console.error('closeHeldSale failed', e);
      flash(`Not cancelled — ${e.message || 'request failed'}.`, true);
    }
    loadHeld();
  };

  const answerLater = async (r, text) => {
    try {
      const res = await answerRedWarning(r.id, text);
      flash(res?.ok ? 'Answer saved in the QA history.' : `Not saved — ${res?.msg || 'the request was refused.'}`, !res?.ok);
    } catch (e) {
      console.error('answerRedWarning failed', e);
      flash(`Not saved — ${e.message || 'request failed'}.`, true);
    }
    loadDue();
  };

  // Dispense = one atomic server call (complete_sale RPC): stock check + sale +
  // shelf decrement + movement + audit. On failure the basket is KEPT and the
  // reason shown. Until migration 0013 is applied, falls back to the legacy
  // non-atomic path so the counter keeps working.
  const complete = async () => {
    if (dispensing || basket.length === 0 || openWarnings.length > 0 || mustAsk) return;
    const tx = 'TX-' + Math.floor(10000 + Math.random() * 89999);
    const patientLabel = patient ? patient.name : (saleFor && held?.label) || 'Walk-in (no profile)';
    const payment = patient?.insurance && patient.insurance !== '—' ? `Insurance · ${patient.insurance}` : 'Cash';
    const isOverride = warnings.length > 0;
    const alerts = isOverride ? warnings.map((w) => w.text) : null;
    const answers = isOverride ? Object.fromEntries(alerts.map((t) => [t, cleared[t]])) : null;
    const itemWord = `${basket.length} item${basket.length === 1 ? '' : 's'}`;
    setDispensing(true);
    try {
      let legacy = false;
      let r;
      try {
        r = await completeSaleRpc({
          tx, patientId: saleFor, patientLabel, discountPct: discount, payment, ...told,
          items: saleItems, override: isOverride, alerts, answers,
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
          reason: isOverride ? alerts.map((t) => cleared[t].answer || 'Emergency, no answer yet').join(' / ') : undefined, alerts: alerts || undefined,
        });
        r = { ok: true };
      }
      if (r?.blocked) setServerFound({ basket, patientId, allergies, warnings: r.warnings.map((w) => ({ kind: w.kind, text: w.text, effect: w.effect, drugIds: w.drug_ids || [] })) });
      if (!r?.ok) { flash(`Not dispensed — ${r?.msg || 'the sale was rejected.'}`, true); return; }
      flash(`Dispensed · ${tx} · ${itemWord} · ${money(totals.total)}${legacy ? ' — apply migration 0013 so dispensing also moves shelf stock' : ' · stock + audit updated'}`, legacy);
      if (held) await closeHeldSale(held.id).catch((e) => console.error('closeHeldSale failed', e));
      resetSale();
      loadHeld(); loadDue();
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
          <AnswersDueCard rows={answersDue} onAnswer={answerLater} />
          <HeldSalesCard
            rows={heldSales} openId={held?.id} onOpen={openHeld} onCancel={cancelHeld}
            drugName={(id) => drugs.find((d) => d.id === id)?.brand || id} patientName={(id) => patients.find((p) => p.id === id)?.name}
          />
          <PatientCard patientId={patientId} setPatientId={choosePatient} patient={patient} patients={patients} onAddPatient={addPatient} drugs={drugs}
            allergyCheck={(
              <AllergyCheck
                key={`${patientId}|${held?.id || ''}`} drugs={drugs} onSave={saveAllergies} urgent={basket.length > 0}
                status={inProfile ? (patient.allergies.length ? 'listed' : 'none') : asked.status} list={allergies}
              />
            )}
          />
          <BasketCard
            basket={basket} setQty={setQty} removeDrug={removeDrug} addDrug={addDrug}
            discount={discount} setDiscount={setDiscount} totals={totals}
            waitingFor={openWarnings.length > 0 ? 'Decide on the red warning above to finish this sale.' : !mustAsk ? null : patientId === '__new' ? 'Save the new patient above, or choose Walk-in, to finish this sale.' : 'Answer the allergy question above to finish this sale.'}
            onComplete={complete} drugs={drugs} busy={dispensing}
            warning={<>
              {analysis.mildCross.map((x) => <MildReactionNote key={x.drug.id} drug={x.drug} names={x.cross} onAnswer={saveReaction} />)}
              {warnings.length > 0 && <RedWarningPanel
                key={`${patientId}|${held?.id || ''}`} warnings={warnings} cleared={cleared} basket={basket} busy={dispensing}
                canContinue={canOverrideSafety(session?.role)} defaultName={held?.label || patient?.name || ''} defaultStep={held?.nextStep || ''}
                onRemove={removeForWarning} onHold={hold} onReaction={saveReaction}
                onClear={(a) => { const seconds = secondsSince(Object.keys(a)); setCleared((c) => ({ ...c, ...Object.fromEntries(Object.entries(a).map(([t, v]) => [t, { ...v, seconds }])) })); }}
                onReopen={(t) => setCleared((c) => { const next = { ...c }; delete next[t]; return next; })}
              />}
            </>}
          />
        </div>
        <ClinicalWindow patient={patient} basket={basket} analysis={analysis} />
      </div>

      {basket.length > 0 && <DosingSchedule basket={basket} patient={patient} />}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(toast.danger ? g.red : g.green, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name={toast.danger ? 'triangle-alert' : 'check'} size={16} style={{ color: toast.danger ? g.red : g.green }} />{toast.msg}
        </div>
      )}
    </>
  );
}
