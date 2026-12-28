// Asking about allergies, choosing them from the list, and showing them.
// Used at the cash screen, in the new patient form and in the patient's profile.
// Why it works this way: DECISIONS.md, entry 3.
import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton, GhostButton } from '../../components/atoms.jsx';
import { allergyOptions, baseName, canCheck, closest, reactionOf } from '../../lib/allergies.js';

const row = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' };
const small = { fontSize: 11.5, color: g.dim, lineHeight: 1.45 };
const optionStyle = { display: 'flex', alignItems: 'baseline', gap: 8, width: '100%', textAlign: 'left', padding: '9px 12px', borderRadius: 10, background: g.fill, border: `1px solid ${g.line}`, color: g.head, fontSize: 13, fontWeight: 700, cursor: 'pointer' };

function Picker({ initial, drugs, busy, onSave, onCancel }) {
  const [list, setList] = useState(initial);
  const [q, setQ] = useState('');
  const options = allergyOptions(drugs);
  const text = q.trim();
  const has = (name) => list.some((x) => baseName(x).toLowerCase() === name.toLowerCase());
  const add = (name) => { if (!has(name)) setList((l) => [...l, name]); setQ(''); };
  const swap = (from, to) => setList((l) => [...new Set(l.map((x) => (x === from ? to : x)))]);
  const found = text
    ? options.filter((o) => !has(o.name) && o.words.toLowerCase().includes(text.toLowerCase())).slice(0, 7)
    : [];
  const meant = text && found.length === 0 ? closest(text, options) : null;

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {list.length > 0 && (
        <div style={{ display: 'grid', gap: 6 }}>
          {list.map((a) => {
            const ok = canCheck(a, drugs);
            const better = ok ? null : closest(a, options);
            return (
              <div key={a} style={{ ...row, padding: '7px 11px', borderRadius: 10, background: tint(ok ? g.red : g.amber, 0.1), border: `1px solid ${tint(ok ? g.red : g.amber, 0.45)}` }}>
                <b style={{ fontSize: 13, color: g.head }}>{a}</b>
                {!ok && <span style={small}>The app cannot check this one.</span>}
                {better && <GhostButton icon="check" onClick={() => swap(a, better)} style={{ padding: '4px 10px', fontSize: 11.5 }}>Change to {better}</GhostButton>}
                <button type="button" onClick={() => setList((l) => l.filter((x) => x !== a))} className="clk" aria-label={`Remove ${a}`} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: g.dim, cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 4 }}><Icon name="x" size={15} /></button>
              </div>
            );
          })}
        </div>
      )}

      <input
        autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search allergies"
        onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) add(found[0].name); }}
        placeholder="Search a group, ingredient or brand, e.g. Augmentin"
        style={{ width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5 }}
      />

      {!text && (
        <div style={{ ...row, gap: 6 }}>
          {options.filter((o) => o.isGroup && !has(o.name)).map((o) => (
            <button type="button" key={o.name} title={o.note} onClick={() => add(o.name)} className="clk" style={{ padding: '7px 12px', borderRadius: 9, background: g.fill, border: `1px solid ${g.line}`, color: g.head, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>{o.name}</button>
          ))}
        </div>
      )}
      {text && (
        <div style={{ display: 'grid', gap: 5 }}>
          {found.map((o) => (
            <button type="button" key={o.name} onClick={() => add(o.name)} className="clk" style={optionStyle}>{o.name}<span style={{ ...small, fontWeight: 500 }}>{o.note}</span></button>
          ))}
          {meant && !has(meant) && <button type="button" onClick={() => add(meant)} className="clk" style={{ ...optionStyle, border: `1px solid ${tint(g.cyan, 0.6)}` }}>Did you mean {meant}?</button>}
          {found.length === 0 && !has(text) && (
            <button type="button" onClick={() => add(text)} className="clk" style={{ ...optionStyle, border: `1px solid ${tint(g.amber, 0.5)}` }}>Add &quot;{text}&quot; as written<span style={{ ...small, fontWeight: 500 }}>It is shown at every sale, but the app cannot check it.</span></button>
          )}
        </div>
      )}

      <div style={{ ...row, justifyContent: 'flex-end' }}>
        <GhostButton icon="chevron-left" onClick={onCancel}>Back</GhostButton>
        <PrimaryButton icon="check" disabled={busy || (list.length === 0 && initial.length === 0)} onClick={() => onSave(list.length ? 'listed' : 'none', list)} style={{ padding: '9px 15px', fontSize: 12.5 }}>
          {list.length || !initial.length ? 'Save allergies' : 'Save: no known allergies'}
        </PrimaryButton>
      </div>
    </div>
  );
}

// A penicillin allergy and a cephalosporin, or the reverse: one question in plain
// words, only when the two meet. Why: DECISIONS.md, entry 4.
// names: the allergies it is about; onAnswer(names, 'serious' | 'mild' | null)
export function ReactionQuestion({ names, onAnswer }) {
  const [unknown, setUnknown] = useState(false); // "Doesn't know" counts for this sale only
  const [busy, setBusy] = useState(false);
  const answer = async (reaction) => { if (busy) return; setBusy(true); await onAnswer(names, reaction); setBusy(false); };
  const serious = names.some((a) => reactionOf(a) === 'serious');
  if (serious || unknown) {
    return (
      <div style={{ ...row, ...small, marginTop: 8, color: g.head }}>
        <span>What happened last time: <b>{serious ? 'signs of a serious reaction' : 'the patient doesn’t know'}</b></span>
        <GhostButton icon="pencil" onClick={() => (serious ? answer(null) : setUnknown(false))} style={{ padding: '4px 10px', fontSize: 11.5 }}>Change</GhostButton>
      </div>
    );
  }
  return (
    <div role="group" aria-label="What happened last time" style={{ marginTop: 10, padding: 12, borderRadius: 12, background: tint(g.amber, 0.12), border: `2px solid ${tint(g.amber, 0.8)}` }}>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: g.head }}>Ask: did you have any of these after the medicine?</div>
      <div style={{ fontSize: 13, color: g.text, lineHeight: 1.5, margin: '6px 0 10px' }}>Swelling of the face or throat, trouble breathing, fainting, itchy bumps within a few hours, blisters or peeling skin, or urgent treatment.</div>
      <div style={row}>
        <GhostButton icon="alert-circle" onClick={() => answer('serious')} style={{ padding: '10px 14px' }}>Yes, one or more</GhostButton>
        <GhostButton icon="check" onClick={() => answer('mild')} style={{ padding: '10px 14px' }}>No, none of these</GhostButton>
        <GhostButton icon="x" onClick={() => setUnknown(true)} style={{ padding: '10px 14px', color: g.dim }}>Doesn&apos;t know</GhostButton>
      </div>
    </div>
  );
}

// After "none of these" the sale goes on, with this note.
export function MildReactionNote({ drug, names, onAnswer }) {
  return (
    <div style={{ ...row, marginTop: 12, padding: '10px 12px', borderRadius: 11, background: tint(g.amber, 0.12), border: `1px solid ${tint(g.amber, 0.6)}` }}>
      <Icon name="alert-circle" size={16} style={{ color: g.amber, flexShrink: 0 }} />
      <div style={{ flex: '1 1 220px', fontSize: 12.5, color: g.head, lineHeight: 1.45 }}><b>{drug.brand}: allergy to {[...new Set(names.map(baseName))].join(', ')}, mild reaction only.</b> It can be given. Ask the patient to stop it and call if a reaction starts.</div>
      <GhostButton icon="pencil" onClick={() => onAnswer(names, null)} style={{ padding: '4px 10px', fontSize: 11.5 }}>Change</GhostButton>
    </div>
  );
}

// status: null (not asked yet) | 'none' | 'listed' | 'not_asked'
// onSave(status, list) keeps the answer. canSkip offers "Could not ask".
export function AllergyCheck({ status, list, drugs, onSave, urgent = false, canSkip = true, question = 'Is the person taking this allergic to any medicine?' }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async (s, l) => {
    if (busy) return;
    setBusy(true);
    const ok = await onSave(s, l);
    setBusy(false);
    if (ok !== false) setOpen(false);
  };
  const unchecked = status === 'listed' && drugs.length > 0 ? list.filter((a) => !canCheck(a, drugs)) : [];
  const picker = <Picker initial={list} drugs={drugs} busy={busy} onSave={save} onCancel={() => setOpen(false)} />;

  if (!status) {
    return (
      <div role="group" aria-label="Allergies" style={{ marginTop: 11, padding: 13, borderRadius: 12, background: tint(g.amber, urgent ? 0.12 : 0.05), border: `${urgent ? 2 : 1}px solid ${tint(g.amber, urgent ? 0.9 : 0.4)}` }}>
        <div style={{ ...row, flexWrap: 'nowrap', fontSize: 13.5, fontWeight: 700, color: g.head, marginBottom: 10 }}><Icon name="alert-circle" size={16} style={{ color: g.amber, flexShrink: 0 }} />{question}</div>
        {open ? picker : (
          <div style={row}>
            <GhostButton icon="check" onClick={() => save('none', [])} style={{ padding: '10px 14px' }}>No known allergies</GhostButton>
            <GhostButton icon="alert-circle" onClick={() => setOpen(true)} style={{ padding: '10px 14px' }}>Yes, choose</GhostButton>
            {canSkip && <GhostButton icon="x" onClick={() => save('not_asked', [])} style={{ padding: '10px 14px', color: g.dim }}>Could not ask</GhostButton>}
          </div>
        )}
      </div>
    );
  }
  if (open) return <div style={{ marginTop: 11, padding: 13, borderRadius: 12, background: g.fill, border: `1px solid ${g.line}` }}>{picker}</div>;
  return (
    <div style={{ marginTop: 11 }}>
      <div style={{ ...row, gap: 7 }}>
        {status === 'none' && <Chip color={g.green} icon="check">No known allergies</Chip>}
        {status === 'not_asked' && <Chip color={g.amber} icon="alert-circle">Allergies not asked</Chip>}
        {status === 'listed' && list.map((a) => <Chip key={a} color={unchecked.includes(a) ? g.amber : g.red} icon="alert-circle">Allergy: {a}</Chip>)}
        <GhostButton icon="pencil" onClick={() => (status === 'not_asked' ? onSave(null, []) : setOpen(true))} style={{ padding: '4px 10px', fontSize: 11.5 }}>Change allergies</GhostButton>
      </div>
      {unchecked.length > 0 && (
        <div style={{ ...small, color: g.head, marginTop: 8, padding: '8px 11px', borderRadius: 10, background: tint(g.amber, 0.12), border: `1px solid ${tint(g.amber, 0.5)}` }}>
          The app cannot check <b>{unchecked.join(', ')}</b>. Check it yourself, or use Change allergies to choose from the list.
        </div>
      )}
    </div>
  );
}
