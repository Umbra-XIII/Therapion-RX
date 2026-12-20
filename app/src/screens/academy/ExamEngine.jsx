import { useState } from 'react';
import { g } from '../../theme.js';
import { Chip, PrimaryButton, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader } from '../../components/ui.jsx';
import { EXAM_DOMAINS, EXAM_DIFFICULTIES, MCQ_BANK } from '../../data/academy.js';
import { createExamPaper, listExamPapers, getExamQuestions, submitExam } from '../../lib/db.js';
import { Toast } from './CaseGenerator.jsx';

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

function Stat({ label, value }) {
  return (
    <div style={{ padding: '12px 14px', borderRadius: 12, background: g.fill, border: `1px solid ${g.lineSoft}`, textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: g.head }}>{value}</div>
      <div style={{ fontSize: 10.5, color: g.faint, fontWeight: 700, marginTop: 2 }}>{label}</div>
    </div>
  );
}

export default function ExamEngine({ session }) {
  const isAcademic = session?.role === 'academic';
  const [mode, setMode] = useState('MCQ');
  const [domain, setDomain] = useState('Mixed');
  const [difficulty, setDifficulty] = useState('Mixed');
  const [paper, setPaper] = useState(null); // {id, seed, questions:[{id,q,opts}]}
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null); // {score, total, correct:[bool]}
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 3500); };

  // Academic: persist a paper + its questions (answer key stored server-side).
  const assign = async () => {
    if (mode !== 'MCQ') { flash('OSCE stations run in the proctored exam client — only MCQ papers persist here.'); return; }
    setBusy(true);
    try {
      await createExamPaper({ kind: mode, domain, difficulty, questions: MCQ_BANK });
      flash(`Paper assigned · ${mode} · ${domain} · ${difficulty} — saved to the exam bank.`);
    } catch (e) {
      console.error('createExamPaper failed', e);
      flash(`Could not assign paper: ${e.message || 'request failed'}.`);
    } finally { setBusy(false); }
  };

  // Student/academic: load the most recent assigned MCQ paper (answer-free).
  const start = async () => {
    setBusy(true);
    try {
      const papers = await listExamPapers();
      const mcq = papers.find((p) => p.kind === 'MCQ');
      if (!mcq) { flash('No MCQ paper assigned yet — an academic assigns one first.'); return; }
      const qs = await getExamQuestions(mcq.id);
      if (!qs.length) { flash('The assigned paper has no questions yet.'); return; }
      setPaper({ id: mcq.id, seed: mcq.id.slice(0, 8).toUpperCase(), questions: qs });
      setAnswers({}); setResult(null);
    } catch (e) {
      console.error('load exam failed', e);
      flash(`Could not load the paper: ${e.message || 'request failed'}.`);
    } finally { setBusy(false); }
  };

  // Submit for server-side scoring (the key never leaves the DB).
  const submit = async () => {
    const arr = paper.questions.map((_, i) => (answers[i] != null ? answers[i] : -1));
    setBusy(true);
    try {
      const r = await submitExam(paper.id, arr);
      setResult(r);
    } catch (e) {
      console.error('submitExam failed', e);
      flash(`Could not submit: ${e.message || 'request failed'}.`);
    } finally { setBusy(false); }
  };

  const allAnswered = paper && Object.keys(answers).length === paper.questions.length;

  return (
    <>
      <CardHeader icon="clipboard-check" eyebrow="THERAPION AI · B2B" title="Examination Engine" right={<Chip color={g.green} icon="shield-check">Zero leakage</Chip>} />

      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 12.5, color: g.dim, lineHeight: 1.6 }}>
          <b style={{ color: g.head }}>University pharmacology partner mode.</b> The answer key is stored server-side and graded on the server — it is never sent to the candidate's browser, so a paper cannot leak its answers.
        </div>
        <div style={{ marginTop: 12 }}><Pills options={['MCQ', 'OSCE']} value={mode} onChange={setMode} /></div>
      </Card>

      {isAcademic && (
        <Card style={{ marginBottom: 16 }}>
          <CardHeader icon="users" eyebrow="ASSIGN TO STUDENTS" title="Academic paper builder" />
          <div style={lbl}>CLINICAL DOMAIN</div>
          <Pills options={EXAM_DOMAINS} value={domain} onChange={setDomain} />
          <div style={lbl}>DIFFICULTY</div>
          <Pills options={EXAM_DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            <PrimaryButton icon="send" onClick={assign} disabled={busy}>Assign paper to students</PrimaryButton>
            <span style={{ fontSize: 12, color: g.faint }}>{mode} · {domain} · {difficulty} difficulty</span>
          </div>
        </Card>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Answer key location" value="Server" />
        <Stat label="Key sent to client" value="Never" />
        <Stat label="Bank questions" value={String(MCQ_BANK.length)} />
        <Stat label="Scored" value="Server-side" />
      </div>

      <Card>
        <CardHeader icon="clipboard-check" eyebrow={paper ? `${mode} PAPER · seed ${paper.seed}` : `${mode} PAPER`} title={paper ? 'Candidate paper' : `${mode} paper`} right={result != null ? <Chip color={g.green}>{result.score} / {result.total}</Chip> : null} />
        {!paper ? (
          <>
            <div style={{ fontSize: 12.5, color: g.dim, marginBottom: 14 }}>Load the assigned paper to sit the exam. Answers are graded on the server and your attempt is recorded.</div>
            <PrimaryButton icon="sparkles" onClick={start} disabled={busy}>{busy ? 'Loading…' : 'Load assigned paper'}</PrimaryButton>
          </>
        ) : mode === 'OSCE' ? (
          <div style={{ fontSize: 12.5, color: g.dim }}>OSCE stations run in the proctored exam client.</div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {paper.questions.map((q, i) => (
              <div key={q.id ?? i}>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head, marginBottom: 7 }}>{i + 1}. {q.q}</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {q.opts.map((opt, j) => {
                    const picked = answers[i] === j;
                    const graded = result != null;
                    const okPick = graded && picked && result.correct[i];
                    const badPick = graded && picked && !result.correct[i];
                    const col = okPick ? g.green : badPick ? g.red : picked ? g.violet : g.line;
                    return (
                      <div key={j} onClick={() => result == null && setAnswers((a) => ({ ...a, [i]: j }))} className={result == null ? 'clk' : ''} style={{ padding: '8px 11px', borderRadius: 10, fontSize: 12.5, color: g.text, background: picked ? `${col}1f` : g.fill, border: `1px solid ${picked ? col : g.line}`, cursor: result == null ? 'pointer' : 'default' }}>{opt}</div>
                    );
                  })}
                </div>
              </div>
            ))}
            {result == null
              ? <PrimaryButton icon="check" onClick={submit} disabled={busy || !allAnswered} style={{ opacity: allAnswered ? 1 : 0.6 }}>{busy ? 'Submitting…' : 'Submit paper'}</PrimaryButton>
              : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 13, color: g.dim }}>Scored <b style={{ color: g.head }}>{result.score}/{result.total}</b> · your picked answers are marked right/wrong (the correct option for misses is not revealed).</div>
                  <GhostButton icon="repeat" onClick={start} disabled={busy}>New attempt</GhostButton>
                </div>
              )}
          </div>
        )}
      </Card>

      {toast && <Toast msg={toast} />}
    </>
  );
}
