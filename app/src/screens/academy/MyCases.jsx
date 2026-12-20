import { useEffect, useState } from 'react';
import { g } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, KpiTile } from '../../components/ui.jsx';
import { AGGREGATED_MISTAKES } from '../../data/academy.js';
import { getCases } from '../../lib/cases.js';
import { Toast } from './CaseGenerator.jsx';

const DIFF_COLOR = { Easy: g.green, Medium: g.amber, Hard: g.red };
const outcomeColor = (o) => (/improved/i.test(o) ? g.green : /progress/i.test(o) ? g.cyan : /new/i.test(o) ? g.violet : g.amber);

export default function MyCases() {
  const [toast, setToast] = useState('');
  const [cases, setCases] = useState([]);
  useEffect(() => { getCases().then(setCases).catch(() => setCases([])); }, []);
  const answered = cases.filter((c) => c.score != null);
  const favourites = cases.filter((c) => c.fav).length;
  const avg = answered.length ? Math.round(answered.reduce((s, c) => s + c.score, 0) / answered.length) : 0;

  return (
    <>
      <CardHeader
        icon="folder" eyebrow="THERAPION AI" title="My Cases"
        right={<GhostButton icon="plus" onClick={() => { setToast('Open Case Generator to synthesise a new case.'); setTimeout(() => setToast(''), 3200); }}>New case</GhostButton>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiTile icon="folder" grad={g.gPrimary} delta="total" deltaColor={g.cyan} label="All cases" value={String(cases.length)} spark={false} />
        <KpiTile icon="check" grad={g.gTeal} delta="done" deltaColor={g.green} label="Answered" value={String(answered.length)} spark={false} />
        <KpiTile icon="star" grad={g.gHot} delta="saved" deltaColor={g.amber} label="Favourites" value={String(favourites)} spark={false} />
      </div>

      <Card style={{ marginBottom: 16 }}>
        <CardHeader icon="folder" eyebrow="LIBRARY" title="Case library" right={<Chip color={g.violet}>{cases.length}</Chip>} />
        <div style={{ display: 'grid', gap: 8 }}>
          {cases.map((c) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px', borderRadius: 12, background: g.fill, border: `1px solid ${g.line}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head, display: 'flex', alignItems: 'center', gap: 7 }}>
                  {c.fav && <Icon name="star" size={13} style={{ color: g.amber }} />}{c.title}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                  {(c.domains || []).map((d) => <Chip key={d} color={g.violet}>{d}</Chip>)}
                  <Chip color={DIFF_COLOR[c.difficulty] || g.dim}>{c.difficulty}</Chip>
                  <span style={{ fontSize: 10.5, color: g.faint }}>{c.when}</span>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: c.score != null ? g.cyan : g.faint }}>{c.score != null ? `${c.score}%` : '—'}</div>
                <div style={{ fontSize: 10.5, color: outcomeColor(c.outcome), fontWeight: 600 }}>{c.outcome}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="two-col">
        <Card variant="kpi">
          <CardHeader icon="award" eyebrow="SCORE" title="Average score" />
          <div style={{ fontSize: 44, fontWeight: 800, color: g.head }}>{avg}%</div>
          <div style={{ fontSize: 12, color: g.dim, marginTop: 4 }}>Average score across answered cases.</div>
          <div style={{ height: 8, borderRadius: 999, background: g.fill, overflow: 'hidden', marginTop: 12 }}>
            <div style={{ width: `${avg}%`, height: '100%', background: g.gTeal }} />
          </div>
        </Card>
        <Card>
          <CardHeader icon="workflow" eyebrow="INSTRUCTOR ANALYTICS" title="Aggregated mistakes" />
          <div style={{ display: 'grid', gap: 9 }}>
            {AGGREGATED_MISTAKES.map((m) => (
              <div key={m.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontSize: 12, color: g.text }}>{m.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: g.amber }}>{m.pct}%</span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: g.fill, overflow: 'hidden' }}>
                  <div style={{ width: `${m.pct}%`, height: '100%', background: g.gHot }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 11, color: g.faint }}>Student errors aggregate into feedback for instructors.</div>
        </Card>
      </div>

      {toast && <Toast msg={toast} />}
    </>
  );
}
