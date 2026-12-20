import { useState } from 'react';
import { g } from '../../theme.js';
import { Chip, PrimaryButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { SEV_COLOR } from '../../data/drugs.js';
import { PATIENTS } from '../../data/patients.js';
import { ENCY_DOMAINS } from '../../data/academy.js';
import { addCase } from '../../lib/cases.js';
import { listDrugs } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';
import { Toast } from './CaseGenerator.jsx';

const DEFAULT_TERM = 'Warfarin';

const field = { width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5 };
const lbl = { fontSize: 11, color: g.faint, fontWeight: 800, letterSpacing: 0.4, margin: '4px 0 8px' };

function Pills({ options, value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
      {options.map((o) => {
        const on = o === value;
        return <span key={o} onClick={() => onChange(o)} className="clk" style={{ padding: '6px 12px', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: on ? g.ink : g.dim, background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}` }}>{o}</span>;
      })}
    </div>
  );
}

// build a layered article from the live drug catalog (RAG-style); fallback note otherwise
function lookup(term, drugs) {
  const t = term.trim().toLowerCase();
  if (!t) return null;
  const d = drugs.find((x) => `${x.brand} ${x.generic} ${x.klass}`.toLowerCase().includes(t));
  if (!d) return { term, generic: false, overview: `No grounded entry for “${term}”. The encyclopedia is RAG-grounded on the pharmacy formulary — try a stocked drug, class or condition (e.g. Warfarin, statin, ACE inhibitor).` };
  return {
    term: d.generic,
    overview: `${d.generic} (${d.brand}) — ${d.klass}. ${d.type === 'Rx' ? 'Prescription-only.' : 'Available OTC.'} Strength stocked: ${d.strength}.`,
    mechanism: `Dosing: ${d.dosing} Timing: ${d.timing}`,
    food: d.food,
    pregnancy: d.pregnancy,
    interactions: d.interactions,
    sideEffects: d.sideEffects,
  };
}

function Layer({ label, children, accent }) {
  return (
    <div style={{ padding: '11px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
      <div style={{ fontSize: 10, color: g.faint, fontWeight: 800, letterSpacing: 0.5, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: accent || g.dim, lineHeight: 1.5 }}>{children}</div>
    </div>
  );
}

export default function Encyclopedia() {
  const { data: drugs, error, retry: load } = useLoad(listDrugs, []);
  const [mode, setMode] = useState('manual');
  const [domain, setDomain] = useState(ENCY_DOMAINS[0]);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [patientId, setPatientId] = useState(PATIENTS[0].id);
  const [term, setTerm] = useState(DEFAULT_TERM);
  const [depth, setDepth] = useState('Standard');
  const [lookedUp, setArticle] = useState(null);
  const [toast, setToast] = useState('');
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3500); };
  // show the default entry until the first explicit lookup
  const article = lookedUp ?? (drugs.length ? lookup(DEFAULT_TERM, drugs) : null);

  const addManual = async () => {
    if (!title.trim()) { flash('Add a case title first.'); return; }
    try {
      await addCase({ title: title.trim(), domains: [domain], body: { summary: summary.trim() } });
      setTitle(''); setSummary(''); flash('Teaching case added to the library.');
    } catch (e) { console.error('addCase failed', e); flash('Could not add the case.'); }
  };
  // Anonymised import: the saved case carries age/sex/conditions only — never
  // the patient's name or id (GDPR: teaching material must not identify anyone).
  const addFromPatient = async () => {
    const p = PATIENTS.find((x) => x.id === patientId);
    const meds = p.meds.map((m) => m.brand).join(', ') || 'no chronic meds';
    const summaryText = `${p.age}${p.sex}, ${p.chronic.join(', ') || 'no chronic conditions'}; allergies: ${p.allergies.join(', ') || 'none'}; meds: ${meds}.`;
    try {
      await addCase({ title: `${p.chronic[0] || 'General'} teaching case — ${p.age}${p.sex}`, domains: [domain], body: { summary: summaryText } });
      flash('Built an anonymised teaching case.');
    } catch (e) { console.error('addCase failed', e); flash('Could not build the case.'); }
  };

  const showStd = depth !== 'Brief';
  const showDet = depth === 'Detailed';

  return (
    <>
      <CardHeader icon="book-open" eyebrow="THERAPION AI" title="Medical Encyclopedia" right={<Chip color={g.violet} icon="brain">Layered depth · RAG</Chip>} />

      <Card style={{ marginBottom: 16 }}>
        <CardHeader icon="book-marked" eyebrow="ACADEMIC" title="Add teaching case" />
        <div style={{ marginBottom: 12 }}><Pills options={[{ k: 'manual', l: 'Manual / database' }, { k: 'patient', l: 'From RX patient' }].map((x) => x.l)} value={mode === 'manual' ? 'Manual / database' : 'From RX patient'} onChange={(v) => setMode(v === 'Manual / database' ? 'manual' : 'patient')} /></div>
        <div style={lbl}>CLINICAL DOMAIN</div>
        <Pills options={ENCY_DOMAINS} value={domain} onChange={setDomain} />
        {mode === 'manual' ? (
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Case title" style={field} />
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} placeholder="Short clinical summary" style={{ ...field, resize: 'vertical' }} />
            <div><PrimaryButton icon="plus" onClick={addManual}>Add case to library</PrimaryButton></div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginTop: 12, flexWrap: 'wrap' }}>
            <label style={{ flex: 1, minWidth: 200 }}><div style={lbl}>RX PATIENT (anonymised on import)</div>
              <select value={patientId} onChange={(e) => setPatientId(e.target.value)} style={{ ...field, appearance: 'none' }}>
                {PATIENTS.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.id}</option>)}
              </select>
            </label>
            <PrimaryButton icon="plus" onClick={addFromPatient}>Add case to library</PrimaryButton>
            <div style={{ width: '100%', fontSize: 11, color: g.faint }}>Demo roster (seed data) — importing live RX patients needs an owner-approved anonymised export, planned with hardening.</div>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader icon="microscope" eyebrow="LOOK UP" title="Search the formulary" />
        {error && <RetryNotice message={error} onRetry={load} style={{ marginBottom: 14 }} />}
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 14 }}>
          <label style={{ flex: 1, minWidth: 200 }}><div style={lbl}>SEARCH A DRUG, CLASS OR CONDITION</div>
            <input value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setArticle(lookup(term, drugs))} placeholder="e.g. Warfarin, statin, ACE inhibitor" style={field} />
          </label>
          <div><div style={lbl}>DEPTH</div><Pills options={['Brief', 'Standard', 'Detailed']} value={depth} onChange={setDepth} /></div>
          <PrimaryButton icon="microscope" onClick={() => setArticle(lookup(term, drugs))}>Look up</PrimaryButton>
        </div>

        {article && (
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: g.head }}>{article.term} <span style={{ fontSize: 11.5, color: g.faint, fontWeight: 500 }}>· reference entry · {depth.toLowerCase()}</span></div>
            <Layer label="OVERVIEW" accent={g.text}>{article.overview}</Layer>
            {article.generic !== false && showStd && <Layer label="MECHANISM & DOSING">{article.mechanism}</Layer>}
            {article.generic !== false && showStd && <div className="two-col"><Layer label="FOOD">{article.food}</Layer><Layer label="PREGNANCY" accent={g.coral}>{article.pregnancy}</Layer></div>}
            {article.generic !== false && showDet && (
              <Layer label="KNOWN INTERACTIONS">
                {article.interactions.length === 0 ? 'No major interactions on file.' : article.interactions.map((it, i) => (
                  <div key={i} style={{ marginBottom: 3 }}><Chip color={SEV_COLOR[it.sev]}>{it.sev}</Chip> <b style={{ color: g.head }}>{it.drug}</b> — {it.text}</div>
                ))}
              </Layer>
            )}
            {article.generic !== false && showDet && (
              <Layer label="SIDE EFFECTS"><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{article.sideEffects.map((s) => <Chip key={s} color={g.coral}>{s}</Chip>)}</div></Layer>
            )}
          </div>
        )}
      </Card>

      {toast && <Toast msg={toast} />}
    </>
  );
}
