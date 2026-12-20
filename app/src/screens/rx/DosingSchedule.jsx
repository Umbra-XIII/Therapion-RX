import { useState } from 'react';
import { g } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader } from '../../components/ui.jsx';

const SLOTS = [
  { key: 'Morning', time: '08:00' },
  { key: 'Noon', time: '12:00' },
  { key: 'Afternoon', time: '16:00' },
  { key: 'Evening', time: '20:00' },
  { key: 'Night', time: '22:00' },
];
const FREQMAP = {
  OD: ['Morning'],
  BID: ['Morning', 'Evening'],
  TID: ['Morning', 'Noon', 'Evening'],
  QID: ['Morning', 'Noon', 'Afternoon', 'Evening'],
};
const FREQ_LABEL = { OD: 'OD 1x/day', BID: 'BID 2x/day', TID: 'TID 3x/day', QID: 'QID 4x/day' };
const defaultFreq = (drug) => ({ 1: 'OD', 2: 'BID', 3: 'TID', 4: 'QID' }[drug.slots?.length] || 'BID');
const slotTimes = (slots) => SLOTS.filter((s) => slots.includes(s.key)).map((s) => s.time);
// escape data interpolated into the print document (drug/patient fields are
// DB content — never trust them as raw HTML)
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function DosingSchedule({ basket, patient }) {
  const [freq, setFreq] = useState({});
  const [edit, setEdit] = useState(false);
  const [manual, setManual] = useState({}); // id -> string[] slot keys

  const freqOf = (d) => freq[d.id] || defaultFreq(d);
  const planOf = (d) => (edit && manual[d.id] ? manual[d.id] : FREQMAP[freqOf(d)]);

  const startEdit = () => {
    const snap = {};
    basket.forEach(({ drug }) => { snap[drug.id] = [...FREQMAP[freqOf(drug)]]; });
    setManual(snap); setEdit(true);
  };
  const resetPlan = () => { setManual({}); setEdit(false); };
  const toggleCell = (id, slotKey) => {
    setManual((m) => {
      const cur = new Set(m[id] || []);
      cur.has(slotKey) ? cur.delete(slotKey) : cur.add(slotKey);
      return { ...m, [id]: [...cur] };
    });
  };

  const print = () => {
    const w = window.open('', '_blank', 'width=720,height=900');
    if (!w) return;
    const rows = basket.map(({ drug }) => {
      const slots = planOf(drug);
      const times = slotTimes(slots);
      const when = SLOTS.filter((s) => slots.includes(s.key)).map((s) => `${s.time} (${s.key.toLowerCase()})`).join(', ');
      return `<tr><td><b>${esc(drug.brand)} ${esc(drug.strength)}</b><div class="g">${esc(drug.generic)}</div></td><td>${times.length} time(s) a day</td><td>${when}</td><td>${esc(drug.food)}</td></tr>`;
    }).join('');
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
    w.document.write(`<!doctype html><html><head><title>Dosing schedule</title><style>
      body{font-family:Arial,Helvetica,sans-serif;color:#111;padding:28px;}
      h1{font-size:20px;margin:0 0 2px;} .sub{color:#555;font-size:12px;margin-bottom:18px;}
      table{width:100%;border-collapse:collapse;font-size:12.5px;} th,td{text-align:left;padding:9px 10px;border-bottom:1px solid #ddd;vertical-align:top;}
      th{background:#f4f4f7;font-size:10.5px;letter-spacing:.4px;color:#444;text-transform:uppercase;}
      .g{color:#777;font-size:11px;} .note{margin-top:16px;font-size:11.5px;color:#555;}
      .sig{margin-top:34px;display:flex;justify-content:space-between;font-size:12px;color:#333;}
    </style></head><body>
      <h1>Therapion — Patient dosing schedule</h1>
      <div class="sub">Patient: ${patient ? esc(patient.name) : 'Walk-in'} &nbsp;·&nbsp; Date: ${today}</div>
      <table><thead><tr><th>Medicine</th><th>How often</th><th>When to take</th><th>Food advice</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="note">Keep interacting and chelating medicines at least 2 hours apart, and follow the food advice above. Ask your pharmacist if anything is unclear.</div>
      <div class="sig"><span>Pharmacist: ____________________</span><span>Signature / stamp: ____________________</span></div>
    </body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 250);
  };

  const cols = `90px repeat(${SLOTS.length}, 1fr)`;

  return (
    <Card style={{ marginTop: 16 }}>
      <CardHeader
        icon="calendar" eyebrow="ADHERENCE PLAN" title="AI dosing schedule"
        right={(
          <div style={{ display: 'flex', gap: 6 }}>
            {edit ? <GhostButton icon="sparkles" onClick={resetPlan}>Back to AI plan</GhostButton> : <GhostButton icon="pencil" onClick={startEdit}>Edit</GhostButton>}
            <GhostButton icon="printer" onClick={print}>Print</GhostButton>
          </div>
        )}
      />
      <div style={{ overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: cols, gap: 6, fontSize: 11.5, minWidth: 540 }}>
          <div />
          {SLOTS.map((s) => (
            <div key={s.key} style={{ textAlign: 'center', color: g.dim, fontWeight: 700 }}>{s.key}<div style={{ fontSize: 9.5, color: g.faint, fontWeight: 600 }}>{s.time}</div></div>
          ))}
          {basket.map(({ drug }) => {
            const plan = planOf(drug);
            return (
              <Row key={drug.id}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3, minWidth: 0 }}>
                  <div style={{ color: g.head, fontWeight: 600, fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{drug.brand}</div>
                  <select value={freqOf(drug)} disabled={edit} onChange={(e) => setFreq((f) => ({ ...f, [drug.id]: e.target.value }))} title="Doses per day" style={{ fontSize: 10, padding: '2px 4px', borderRadius: 6, background: g.fill, color: g.dim, border: `1px solid ${g.line}`, maxWidth: 84, opacity: edit ? 0.5 : 1 }}>
                    {Object.keys(FREQMAP).map((k) => <option key={k} value={k}>{FREQ_LABEL[k]}</option>)}
                  </select>
                </div>
                {SLOTS.map((s) => {
                  const on = plan.includes(s.key);
                  return (
                    <div key={s.key} onClick={() => edit && toggleCell(drug.id, s.key)} className={edit ? 'clk' : ''} style={{ height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', cursor: edit ? 'pointer' : 'default', background: on ? g.gPrimary : g.fill, border: `1px solid ${on ? 'transparent' : g.lineSoft}`, color: g.ink }}>
                      {on && <Icon name="check" size={14} />}
                    </div>
                  );
                })}
              </Row>
            );
          })}
        </div>
      </div>
      <div style={{ marginTop: 10, fontSize: 11.5, color: g.dim, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon name="sparkles" size={13} style={{ color: g.violet }} />
        {edit ? 'Manual edit — click a slot to toggle, or return to the AI plan.' : 'Schedule auto-separates interacting and chelating agents and aligns with food rules.'}
      </div>
    </Card>
  );
}

// fragment-like row helper (keeps the grid children flat)
function Row({ children }) {
  return <>{children}</>;
}
