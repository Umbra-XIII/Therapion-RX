// Red safety warnings at the counter: Remove, Hold or Continue.
// Why it works this way, what was rejected and when to change it:
// DECISIONS.md, entries 1 and 2. The rules are enforced by migrations 0017 and 0018.
import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { answerFlag } from '../../lib/safety.js';
import { ReactionQuestion } from './Allergies.jsx';

const QUESTION = 'What did you do to make this safe for the patient?';
const inputStyle = { width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13 };
const labelStyle = { display: 'block', fontSize: 12.5, color: g.head, fontWeight: 700, margin: '10px 0 6px' };
const small = { fontSize: 11.5, color: g.dim, lineHeight: 1.45 };
const row = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' };

const ago = (iso) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  return min < 1440 ? `${Math.round(min / 60)} h ago` : `${Math.round(min / 1440)} d ago`;
};

/* ---------------- the warning, inside the basket ---------------- */
// warnings: every red warning of the basket; cleared: { [text]: { answer, emergency } }
export function RedWarningPanel({ warnings, cleared, basket, canContinue, defaultName, defaultStep, busy, onRemove, onHold, onClear, onReopen, onReaction }) {
  const [picked, setMode] = useState(null); // null | 'hold' | 'continue'
  const [drafts, setDrafts] = useState({});
  const [name, setName] = useState(defaultName);
  const [step, setStep] = useState(defaultStep);
  const open = warnings.filter((w) => !cleared[w.text]);
  const done = warnings.filter((w) => cleared[w.text]);
  // expired stock has no way to continue, for any role (DECISIONS.md, entry 2)
  const expired = open.some((w) => w.kind === 'expired');
  const mode = expired && picked === 'continue' ? null : picked;
  const allAnswered = open.every((w) => (drafts[w.text] || '').trim());

  const holdNow = () => onHold({ label: name.trim(), nextStep: step.trim() });
  const proceed = (emergency) => {
    onClear(Object.fromEntries(open.map((w) => {
      const answer = (drafts[w.text] || '').trim();
      return [w.text, { answer: answer || null, emergency: emergency && !answer }];
    })));
    setMode(null);
  };

  return (
    <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
      {open.length > 0 && (
        <div role="alert" style={{ borderRadius: 14, padding: 14, background: tint(g.red, 0.08), border: `1px solid ${tint(g.red, 0.5)}`, boxShadow: `0 0 30px -12px ${g.red}` }}>
          <div style={{ ...row, color: g.red, fontWeight: 800, fontSize: 13.5, marginBottom: 10 }}>
            <Icon name="shield-alert" size={18} />
            {open.length === 1 ? 'Red warning' : `${open.length} red warnings`}
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {open.map((w) => {
              // newest drug in the basket first: it is usually the one that caused the warning
              const drugs = basket.filter((b) => w.drugIds.includes(b.drug.id)).map((b) => b.drug).reverse();
              return (
                <div key={w.text}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: g.head }}>{w.text}</div>
                  {w.effect && <div style={{ ...small, fontSize: 12.5, color: g.text, marginTop: 3 }}><b>Risk:</b> {w.effect}</div>}
                  {w.cross?.length > 0 && <ReactionQuestion key={w.cross.join()} names={w.cross} onAnswer={onReaction} />}
                  {mode === 'continue' ? (
                    <label>
                      <span style={labelStyle}>{QUESTION}</span>
                      <textarea rows={2} value={drafts[w.text] || ''} onChange={(e) => setDrafts((d) => ({ ...d, [w.text]: e.target.value }))} style={{ ...inputStyle, resize: 'vertical' }} />
                    </label>
                  ) : (
                    <div style={{ ...row, marginTop: 9 }}>
                      {drugs.map((d, i) => (i === 0
                        ? <PrimaryButton key={d.id} icon="trash" onClick={() => onRemove(d.id)} style={{ flex: '1 1 200px' }}>Remove {d.brand}</PrimaryButton>
                        : <GhostButton key={d.id} icon="trash" onClick={() => onRemove(d.id)} style={{ padding: '11px 13px' }}>Remove {d.brand} instead</GhostButton>))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {mode === null && (
            <div style={{ ...row, marginTop: 10 }}>
              <GhostButton icon="clock" onClick={() => setMode('hold')} style={{ flex: 1, justifyContent: 'center', padding: '10px 13px' }}>Hold and check</GhostButton>
              {canContinue && !expired && <GhostButton icon="arrow-right" onClick={() => setMode('continue')} style={{ color: g.dim, fontSize: 12 }}>Continue anyway</GhostButton>}
            </div>
          )}
          {mode === null && expired && (
            <div style={{ ...small, marginTop: 9 }}>Expired medicine cannot be sold, also not in an emergency. Remove it, or hold the sale until an in-date pack is on the shelf.</div>
          )}
          {mode === null && !canContinue && !expired && (
            <div style={{ ...small, marginTop: 9 }}>Only the owner or a pharmacist can continue this sale. Put it on hold and they can open it from their own login.</div>
          )}

          {mode === 'hold' && (
            // plain buttons, not a <form>: file previews block form submission
            <div onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') holdNow(); }}>
              <label><span style={labelStyle}>Patient&apos;s name</span><input value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} /></label>
              <label><span style={labelStyle}>What are you waiting for?</span><input autoFocus value={step} onChange={(e) => setStep(e.target.value)} placeholder="e.g. waiting for Dr. Ahmad" style={inputStyle} /></label>
              <div style={{ ...row, marginTop: 11, justifyContent: 'flex-end' }}>
                <GhostButton icon="chevron-left" onClick={() => setMode(null)}>Back</GhostButton>
                <PrimaryButton icon="clock" disabled={busy} onClick={holdNow}>Hold and serve the next patient</PrimaryButton>
              </div>
            </div>
          )}

          {mode === 'continue' && (
            <>
              <div style={{ ...row, marginTop: 11, justifyContent: 'flex-end' }}>
                <GhostButton icon="chevron-left" onClick={() => setMode(null)}>Back</GhostButton>
                <PrimaryButton icon="check" disabled={!allAnswered} onClick={() => proceed(false)}>Save {open.length === 1 ? 'answer' : 'answers'} and continue</PrimaryButton>
              </div>
              {!allAnswered && (
                <div style={{ ...row, marginTop: 12, paddingTop: 11, borderTop: `1px solid ${tint(g.red, 0.25)}`, justifyContent: 'space-between' }}>
                  <span style={{ ...small, flex: '1 1 180px' }}>Emergency? Give the medicine now and write the answer before your shift ends.</span>
                  <GhostButton icon="zap" onClick={() => proceed(true)}>Emergency, answer later</GhostButton>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {done.map((w) => {
        const a = cleared[w.text];
        const color = a.emergency ? g.amber : g.green;
        return (
          <div key={w.text} style={{ ...row, flexWrap: 'nowrap', padding: '9px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${tint(color, 0.4)}` }}>
            <Icon name={a.emergency ? 'zap' : 'check'} size={15} style={{ color, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: g.head }}>{w.text}</div>
              <div style={small}>{a.emergency ? 'Emergency. Your answer is due before your shift ends.' : a.answer}</div>
            </div>
            <GhostButton icon="pencil" onClick={() => { setDrafts((d) => ({ ...d, [w.text]: a.answer || '' })); setMode('continue'); onReopen(w.text); }} style={{ padding: '5px 10px', fontSize: 11.5 }}>Change</GhostButton>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- sales on hold ---------------- */
export function HeldSalesCard({ rows, openId, drugName, patientName, onOpen, onCancel }) {
  const [asking, setAsking] = useState(null); // id waiting for a second tap on Cancel
  if (rows.length === 0) return null;
  return (
    <Card style={{ marginBottom: 14, border: `1px solid ${tint(g.amber, 0.45)}` }}>
      <CardHeader icon="clock" eyebrow="WAITING" title="Sales on hold" right={<Chip color={g.amber}>{rows.length}</Chip>} />
      {rows.map((h) => (
        <div key={h.id} style={{ ...row, padding: '10px 0', borderTop: `1px solid ${g.lineSoft}` }}>
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: g.head }}>{h.label || patientName(h.patientId) || 'Walk-in'} <span style={{ ...small, fontWeight: 500 }}>· {ago(h.at)}</span></div>
            <div style={{ fontSize: 12.5, color: g.amber, fontWeight: 600 }}>{h.nextStep || 'No next step written'}</div>
            <div style={small}>{h.items.map((it) => drugName(it.drug_id)).join(', ')}{h.heldBy ? ` · held by ${h.heldBy}` : ''}</div>
          </div>
          {openId === h.id ? <Chip color={g.cyan}>Open now</Chip> : asking === h.id ? (
            <>
              <GhostButton icon="trash" onClick={() => { setAsking(null); onCancel(h); }} style={{ color: g.red }}>Yes, cancel this sale</GhostButton>
              <GhostButton onClick={() => setAsking(null)}>Keep it</GhostButton>
            </>
          ) : (
            <>
              <GhostButton icon="arrow-right" onClick={() => onOpen(h)}>Open</GhostButton>
              <GhostButton icon="x" onClick={() => setAsking(h.id)}>Cancel</GhostButton>
            </>
          )}
        </div>
      ))}
    </Card>
  );
}

/* ---------------- emergency answers still missing ---------------- */
export function AnswersDueCard({ rows, onAnswer }) {
  const [drafts, setDrafts] = useState({});
  if (rows.length === 0) return null;
  return (
    <Card style={{ marginBottom: 14, border: `1px solid ${tint(g.red, 0.4)}` }}>
      <CardHeader icon="zap" eyebrow="BEFORE THE SHIFT ENDS" title="Emergency answers missing" right={<Chip color={g.red}>{rows.length}</Chip>} />
      {rows.map((r) => {
        const text = (drafts[r.id] || '').trim();
        return (
          <div key={r.id} style={{ padding: '10px 0', borderTop: `1px solid ${g.lineSoft}` }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{r.warning}</div>
            <div style={small}>{[r.tx, r.patient || 'Walk-in', r.staff, ago(r.at)].filter(Boolean).join(' · ')}</div>
            <label>
              <span style={labelStyle}>{QUESTION}</span>
              <textarea rows={2} value={drafts[r.id] || ''} onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))} style={{ ...inputStyle, resize: 'vertical' }} />
            </label>
            <div style={{ ...row, justifyContent: 'flex-end', marginTop: 8 }}>
              <PrimaryButton icon="check" disabled={!text} onClick={() => onAnswer(r, text)} style={{ padding: '8px 14px', fontSize: 12.5 }}>Save answer</PrimaryButton>
            </div>
          </div>
        );
      })}
    </Card>
  );
}

/* ---------------- QA history (Audit screen) ---------------- */
const OUTCOME = {
  removed: { label: 'Drug removed', color: g.green },
  held: { label: 'Held', color: g.amber },
  continued: { label: 'Continued', color: g.red },
};

export function RedWarningHistory({ rows, loading, error, onRetry }) {
  const [filter, setFilter] = useState('all');
  const missing = (r) => r.outcome === 'continued' && !r.answer;
  const marked = (r) => missing(r) || Boolean(answerFlag(r, rows));
  const times = rows.map((r) => r.seconds).filter((s) => s != null).sort((a, b) => a - b);
  const median = times.length ? times[Math.floor((times.length - 1) / 2)] : null;
  const count = (o) => rows.filter((r) => r.outcome === o).length;
  const tabs = [
    ['all', `All ${rows.length}`], ['removed', `Removed ${count('removed')}`], ['held', `Held ${count('held')}`],
    ['continued', `Continued ${count('continued')}`], ['check', `To check ${rows.filter(marked).length}`],
  ];
  const shown = rows.filter((r) => filter === 'all' || (filter === 'check' ? marked(r) : r.outcome === filter));

  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHeader icon="shield-alert" eyebrow="QA HISTORY" title="Red warnings" right={median != null && <Chip color={g.cyan} icon="clock">Half decided within {median} s</Chip>} />
      {error ? <RetryNotice message={error} onRetry={onRetry} /> : loading ? (
        <div style={small}>Loading red warnings…</div>
      ) : rows.length === 0 ? (
        <div style={small}>No red warnings recorded yet. Each one appears here with what it can cause, what was done and the answer.</div>
      ) : (
        <>
          <div style={{ ...row, marginBottom: 8 }}>
            {tabs.map(([key, label]) => {
              const on = key === filter;
              return <button type="button" key={key} onClick={() => setFilter(key)} aria-pressed={on} className="clk" style={{ padding: '6px 12px', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: on ? g.ink : g.dim, background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}` }}>{label}</button>;
            })}
          </div>
          {shown.length === 0 && <div style={small}>Nothing here.</div>}
          {shown.map((r) => {
            const flag = answerFlag(r, rows);
            return (
              <div key={r.id} style={{ padding: '11px 0', borderTop: `1px solid ${g.lineSoft}` }}>
                <div style={row}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{r.warning}</span>
                  <Chip color={OUTCOME[r.outcome].color}>{OUTCOME[r.outcome].label}</Chip>
                  {r.emergency && <Chip color={g.amber} icon="zap">Emergency</Chip>}
                  {missing(r) && <Chip color={g.red}>Answer missing</Chip>}
                  {flag && <Chip color={g.amber}>{flag} answer</Chip>}
                </div>
                {r.effect && <div style={{ fontSize: 12.5, color: g.dim, marginTop: 3 }}><b>Risk:</b> {r.effect}</div>}
                {r.answer && <div style={{ fontSize: 12.5, color: g.text, marginTop: 3 }}><b>Made safe by:</b> {r.answer}</div>}
                <div style={{ fontSize: 11, color: g.faint, marginTop: 3 }}>
                  {[new Date(r.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }), r.staff, r.patient || 'Walk-in', r.tx, r.seconds != null && `decided in ${r.seconds} s`,
                    r.emergency && r.answeredAt && `answered ${new Date(r.answeredAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} by ${r.answeredBy}`].filter(Boolean).join(' · ')}
                </div>
              </div>
            );
          })}
        </>
      )}
    </Card>
  );
}
