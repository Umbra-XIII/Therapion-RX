import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader } from '../../components/ui.jsx';
import { CASE_DOMAINS, DIFFICULTIES, HOW_IT_WORKS, generateCase } from '../../data/academy.js';
import { addCase } from '../../lib/cases.js';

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
const lbl = { fontSize: 11, color: g.faint, fontWeight: 800, letterSpacing: 0.4, margin: '4px 0 8px' };

export default function CaseGenerator() {
  const [domain, setDomain] = useState(CASE_DOMAINS[0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [vignette, setVignette] = useState(null);
  const [toast, setToast] = useState('');
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3500); };

  const generate = () => setVignette(generateCase(domain));
  const save = async () => {
    try {
      await addCase({ title: `${domain} case · ${difficulty}`, domains: [domain], difficulty, body: vignette });
      flash('Saved to My Cases.');
    } catch (e) {
      console.error('addCase failed', e);
      flash('Could not save the case.');
    }
  };

  return (
    <>
      <CardHeader icon="sparkles" eyebrow="THERAPION AI" title="AI Case Generator" right={<Chip color={g.violet} icon="brain">RAG-grounded on pharmacy data</Chip>} />
      <div className="two-col">
        <Card variant="kpi">
          <CardHeader icon="sparkles" eyebrow="CHAT-STYLE SETUP" title="Configure a case" />
          <div style={lbl}>CLINICAL DOMAIN</div>
          <Pills options={CASE_DOMAINS} value={domain} onChange={setDomain} />
          <div style={lbl}>DIFFICULTY</div>
          <Pills options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <div style={{ marginTop: 16 }}><PrimaryButton icon="sparkles" onClick={generate}>Generate live case</PrimaryButton></div>
          <div style={{ marginTop: 10, fontSize: 11, color: g.faint, lineHeight: 1.5 }}>Cases are synthesised from anonymised pharmacy patterns — never reused verbatim.</div>
        </Card>
        <Card>
          <CardHeader icon="brain" eyebrow="THERAPION AI" title="How it works" />
          <div style={{ display: 'grid', gap: 10 }}>
            {HOW_IT_WORKS.map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 11 }}>
                <div style={{ width: 26, height: 26, borderRadius: 8, background: g.gViolet, display: 'grid', placeItems: 'center', color: g.ink, fontWeight: 800, fontSize: 12, flexShrink: 0 }}>{i + 1}</div>
                <div><div style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{s.title}</div><div style={{ fontSize: 11.5, color: g.dim }}>{s.text}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {vignette && (
        <Card variant="kpi" style={{ marginTop: 16 }}>
          <CardHeader icon="brain" eyebrow={`SYNTHESISED · seed ${vignette.seed}`} title={vignette.who} right={<Chip color={g.violet}>{domain} · {difficulty}</Chip>} />
          <div style={{ display: 'grid', gap: 10 }}>
            <Field label="PRESENTATION">{vignette.presentation}</Field>
            <div className="two-col">
              <Field label="VITALS">{vignette.vitals}</Field>
              <Field label="LABS">{vignette.labs}</Field>
            </div>
            <Field label="CLINICAL TASK" accent={g.magenta}>{vignette.task}</Field>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <PrimaryButton icon="check" onClick={save}>Save to My Cases</PrimaryButton>
            <GhostButton icon="repeat" onClick={generate}>Regenerate</GhostButton>
          </div>
        </Card>
      )}

      {toast && <Toast msg={toast} />}
    </>
  );
}

function Field({ label, accent, children }) {
  return (
    <div style={{ padding: '10px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
      <div style={{ fontSize: 10, color: g.faint, fontWeight: 800, letterSpacing: 0.5, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: accent || g.text, lineHeight: 1.5 }}>{children}</div>
    </div>
  );
}
export function Toast({ msg }) {
  return (
    <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(g.violet, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9 }}>
      <Icon name="check" size={16} style={{ color: g.violet }} />{msg}
    </div>
  );
}
