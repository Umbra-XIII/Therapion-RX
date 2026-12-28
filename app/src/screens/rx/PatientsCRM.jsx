import { useEffect, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, KpiTile, RetryNotice } from '../../components/ui.jsx';
import { TIER_COLOR, loyaltyMembers } from '../../data/crm.js';
import { recordAudit } from '../../lib/audit.js';
import { listPatients, erasePatient as erasePatientDb, listCampaigns, listDrugs, setPatientAllergies, isMissingRpc } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';
import { AllergyCheck } from './Allergies.jsx';

const initialOf = (name) => name.trim().charAt(0).toUpperCase();
const avatarGrad = (p) => (p.pregnant ? g.gHot : g.gViolet);

/* ---- patient list row ---- */
function PatientRow({ p, selected, onSelect }) {
  return (
    <div onClick={onSelect} className="clk" style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 12px', borderRadius: 13, cursor: 'pointer', background: selected ? tint(g.violet, 0.12) : g.fill, border: `1px solid ${selected ? g.violet : g.line}` }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: avatarGrad(p), display: 'grid', placeItems: 'center', color: g.ink, fontWeight: 800, flexShrink: 0 }}>{initialOf(p.name)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: g.head, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
        <div style={{ fontSize: 11, color: g.faint }}>{p.age != null ? `${p.age}${p.sex}` : p.sex} · {p.id}</div>
      </div>
      {p.pregnant && <Icon name="baby" size={15} style={{ color: g.magenta, flexShrink: 0 }} />}
    </div>
  );
}

/* ---- patient detail ---- */
function HistoryCard({ p }) {
  return (
    <Card>
      <CardHeader icon="pill" eyebrow="HISTORY" title="Active medications" />
      {p.meds.length === 0 ? (
        <div style={{ color: g.faint, fontSize: 13 }}>No chronic medications on file.</div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {p.meds.map((m) => (
            <div key={m.brand} style={{ padding: '9px 11px', borderRadius: 11, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{m.brand} {m.strength}</div>
              <div style={{ fontSize: 11.5, color: g.dim }}>{m.generic} · {m.timing}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function NotesCard({ p }) {
  return (
    <Card>
      <CardHeader icon="file-text" eyebrow="QA" title="Clinical notes" />
      <div style={{ display: 'grid', gap: 7 }}>
        {p.notes.map((n, i) => <div key={i} style={{ fontSize: 12.5, color: g.dim, lineHeight: 1.5 }}>{n}</div>)}
        <div style={{ fontSize: 11, color: g.faint, marginTop: 4 }}>Last visit: {p.lastVisit}</div>
      </div>
    </Card>
  );
}

function PatientDetail({ p, drugs, onAllergies, onExport, onErase, confirmErase, setConfirmErase }) {
  return (
    <div>
      <Card variant="kpi" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: avatarGrad(p), display: 'grid', placeItems: 'center', color: g.ink, fontWeight: 800, fontSize: 22, flexShrink: 0 }}>{initialOf(p.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: g.head }}>{p.name}</div>
            <div style={{ fontSize: 12.5, color: g.dim }}>{p.id}{p.age != null ? ` · ${p.age} yrs` : ''} · {p.sex === 'F' ? 'Female' : 'Male'}{p.weightKg ? ` · ${p.weightKg} kg` : ''} · {p.phone}</div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            {p.tier ? <Chip color={TIER_COLOR[p.tier]} icon="award">{p.tier}</Chip> : <Chip color={g.faint}>No tier</Chip>}
            <div style={{ fontSize: 11, color: g.faint, marginTop: 4 }}>{p.points} pts · {p.insurance}</div>
          </div>
        </div>

        {/* GDPR data rights */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 13, paddingTop: 12, flexWrap: 'wrap', borderTop: `1px solid ${g.lineSoft}` }}>
          <span style={{ fontSize: 10, letterSpacing: 1, color: g.faint, fontWeight: 800 }}>DATA RIGHTS</span>
          {confirmErase ? (
            <>
              <span style={{ fontSize: 12, color: g.red, fontWeight: 700 }}>Permanently erase {p.name}?</span>
              <button onClick={onErase} className="clk" style={{ ...dangerBtn }}><Icon name="trash" size={14} />Yes, erase</button>
              <GhostButton icon="x" onClick={() => setConfirmErase(false)}>Cancel</GhostButton>
            </>
          ) : (
            <>
              <GhostButton icon="file-text" onClick={onExport}>Export data</GhostButton>
              <GhostButton icon="trash" onClick={() => setConfirmErase(true)}>Erase patient</GhostButton>
              <span style={{ fontSize: 10.5, color: g.faint, marginLeft: 'auto' }}>GDPR Art. 15 / 17 / 20</span>
            </>
          )}
        </div>

        {/* clinical badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 13 }}>
          {p.pregnant && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, color: g.ink, background: g.magenta, boxShadow: `0 0 14px ${tint(g.magenta, 0.4)}` }}>
              <Icon name="baby" size={12} />Pregnant · {p.trimester} trimester
            </span>
          )}
          {p.chronic.map((c) => <Chip key={c} color={g.dim}>{c}</Chip>)}
        </div>
        <AllergyCheck
          key={p.id} drugs={drugs} canSkip={false} question="Nobody has asked about allergies yet. Is the patient allergic to any medicine?"
          status={p.allergies.length ? 'listed' : p.allergiesAsked === false ? null : 'none'} list={p.allergies} onSave={(status, list) => onAllergies(p, list)}
        />
      </Card>

      <div className="two-col">
        <HistoryCard p={p} />
        <NotesCard p={p} />
      </div>
    </div>
  );
}

/* ---- CRM & loyalty ---- */
function CrmLoyalty({ patients, campaigns }) {
  const members = loyaltyMembers(patients);
  // live figures from the loaded roster (no more prototype sample numbers)
  const kpis = [
    { key: 'members', icon: 'users', grad: g.gPrimary, delta: 'live', deltaColor: g.cyan, label: 'Loyalty members', value: String(members.length) },
    { key: 'gold', icon: 'award', grad: g.gViolet, delta: 'live', deltaColor: g.amber, label: 'Gold tier', value: String(patients.filter((p) => p.tier === 'Gold').length) },
    { key: 'points', icon: 'star', grad: g.gTeal, delta: 'live', deltaColor: g.teal, label: 'Points balance', value: patients.reduce((n, p) => n + (p.points || 0), 0).toLocaleString('en-US') },
    { key: 'preg', icon: 'baby', grad: g.gHot, delta: 'flagged', deltaColor: g.magenta, label: 'Pregnancy flags', value: String(patients.filter((p) => p.pregnant).length) },
  ];
  return (
    <div style={{ marginTop: 26 }}>
      <CardHeader icon="heart" eyebrow="RELATIONSHIPS" title="CRM & Loyalty" right={<Chip color={g.magenta} icon="star">Royalty rewards engine</Chip>} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
        {kpis.map((k) => <KpiTile key={k.key} icon={k.icon} grad={k.grad} delta={k.delta} deltaColor={k.deltaColor} label={k.label} value={k.value} spark={false} />)}
      </div>
      <div className="dash-2col">
        <Card>
          <CardHeader icon="award" eyebrow="ROYALTY TIERS" title="Loyalty members" />
          <div style={{ display: 'grid', gap: 7 }}>
            {members.map((m) => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${g.lineSoft}` }}>
                <div style={{ width: 30, height: 30, borderRadius: 9, background: avatarGrad(m), display: 'grid', placeItems: 'center', color: g.ink, fontWeight: 800, fontSize: 12, flexShrink: 0 }}>{initialOf(m.name)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{m.name}</div>
                  <div style={{ fontSize: 10.5, color: g.faint }}>{m.id} · last visit {m.lastVisit}</div>
                </div>
                <Chip color={TIER_COLOR[m.tier]}>{m.tier}</Chip>
                <span style={{ fontSize: 13, fontWeight: 700, color: g.head, width: 56, textAlign: 'right' }}>{m.points}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader icon="send" eyebrow="AI OUTREACH" title="Smart campaigns" />
          <div style={{ display: 'grid', gap: 8 }}>
            {campaigns.length === 0 && <div style={{ fontSize: 12, color: g.faint }}>No active campaigns.</div>}
            {campaigns.map((c) => (
              <div key={c.title} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}` }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: c.color || g.violet }}>{c.title}</div>
                  <div style={{ fontSize: 11, color: g.dim }}>{c.detail}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: g.faint }}>Campaign sending goes live with Phase 4 (AI outreach).</div>
        </Card>
      </div>
    </div>
  );
}

/* ---- screen ---- */
export default function PatientsCRM() {
  const { data: patients, setData: setPatients, loading, error, retry: load } = useLoad(listPatients, []);
  const { data: drugs } = useLoad(listDrugs, []);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const [toast, setToast] = useState('');
  // default to the first profile until one is picked (list loads after mount)
  const activeId = selectedId || patients[0]?.id || null;
  const patient = patients.find((p) => p.id === activeId) || null;

  useEffect(() => { listCampaigns().then(setCampaigns).catch((e) => console.error('listCampaigns failed', e)); }, []);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3800); };

  const exportPatient = (p) => {
    const data = { exportedAt: new Date().toISOString(), basis: 'GDPR Art. 15 / 20 data export', patient: p };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `therapion-patient-${p.id}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    recordAudit({ act: 'Data export (Art. 15/20)', risk: 'ok', patient: p.name });
    flash(`Exported ${p.name}'s record · therapion-patient-${p.id}.json`);
  };

  const saveAllergies = async (p, list) => {
    try {
      const r = await setPatientAllergies(p.id, list);
      if (!r?.ok) { flash(`Not saved: ${r?.msg || 'the request was refused.'}`); return false; }
      setPatients(patients.map((x) => (x.id === p.id ? { ...x, allergies: r.allergies, allergiesAsked: true } : x)));
      flash(`Allergies saved for ${p.name}.`);
      return true;
    } catch (e) {
      console.error('setPatientAllergies failed', e);
      flash(isMissingRpc(e) ? 'Changing allergies needs migration 0019.' : `Not saved: ${e.message || 'request failed'}.`);
      return false;
    }
  };

  const erasePatient = async (p) => {
    setConfirmErase(false);
    try {
      await erasePatientDb(p.id); // real Art. 17 delete (patient_meds cascade in the DB)
    } catch (e) {
      console.error('erasePatient failed', e);
      flash(`Could not erase ${p.name}: ${e.message || 'request failed'}.`);
      return;
    }
    const next = patients.filter((x) => x.id !== p.id);
    setPatients(next);
    setSelectedId(next[0]?.id || null);
    recordAudit({ act: 'Patient erasure (Art. 17)', risk: 'crit', patient: p.name });
    flash(`Erased ${p.name} (GDPR Art. 17). ${next.length} profiles remain.`);
  };

  return (
    <>
      <CardHeader icon="users" eyebrow="RX AI" title="Patient Profiles" subtitle={`${patients.length} profiles · feed Therapion AI cases`} right={<Chip color={g.violet} icon="database">Profiles feed Therapion AI cases</Chip>} />
      {error ? (
        <RetryNotice message={error} onRetry={load} />
      ) : patient ? (
        <div className="drugs-2col">
          <div style={{ display: 'grid', gap: 8, maxHeight: 'calc(100vh - 240px)', overflowY: 'auto', paddingRight: 4, alignContent: 'start' }}>
            {patients.map((p) => <PatientRow key={p.id} p={p} selected={p.id === activeId} onSelect={() => { setSelectedId(p.id); setConfirmErase(false); }} />)}
          </div>
          <PatientDetail p={patient} drugs={drugs} onAllergies={saveAllergies} onExport={() => exportPatient(patient)} onErase={() => erasePatient(patient)} confirmErase={confirmErase} setConfirmErase={setConfirmErase} />
        </div>
      ) : (
        <Card><div style={{ color: g.faint, padding: '8px 0' }}>{loading ? 'Loading patients…' : 'No patient profiles yet — add one from Point of Sale.'}</div></Card>
      )}

      <CrmLoyalty patients={patients} campaigns={campaigns} />

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(g.cyan, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9 }}>
          <Icon name="check" size={16} style={{ color: g.cyan }} />{toast}
        </div>
      )}
    </>
  );
}
const dangerBtn = { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px 13px', borderRadius: 11, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', color: g.ink, background: g.gHot, border: 'none' };
