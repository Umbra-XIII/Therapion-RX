import { useState } from 'react';
import { g, tint } from '../theme.js';
import Icon from '../components/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { Emblem, IconTile, Chip, GhostButton } from '../components/atoms.jsx';

const CHIPS = [
  { color: g.magenta, icon: 'baby', label: 'Pregnancy-safe dispensing' },
  { color: g.violet, icon: 'shield-check', label: 'Zero-leakage exams' },
  { color: g.teal, icon: 'sparkles', label: 'Live AI case generation' },
  { color: g.cyan, icon: 'fingerprint', label: 'Hash-chained audit' },
];

function EntryCard({ accent, grad, icon, title, desc, onClick, featured }) {
  return (
    <div
      className="land-card clk"
      onClick={onClick}
      style={{
        textAlign: 'left', padding: 22, borderRadius: 20, cursor: 'pointer',
        position: 'relative', overflow: 'hidden', background: g.panel,
        backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
        border: featured ? `1px solid ${g.magenta}66` : `1px solid ${g.line}`,
        boxShadow: featured
          ? '0 0 44px -14px rgba(255,46,166,0.55)'
          : '0 18px 40px -22px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: grad }} />
      <IconTile icon={icon} grad={grad} />
      <div className="orb" style={{ fontSize: 18, fontWeight: 700, color: g.head, marginTop: 14 }}>{title}</div>
      <div style={{ fontSize: 12.5, color: g.dim, marginTop: 7, lineHeight: 1.55, minHeight: 40 }}>{desc}</div>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 14, fontSize: 13, fontWeight: 700, color: accent }}>
        Enter <Icon name="arrow-right" size={15} />
      </div>
    </div>
  );
}

const P = ({ children }) => <div style={{ fontSize: 13, color: g.dim, lineHeight: 1.7, marginTop: 10 }}>{children}</div>;

function StoryModal({ onClose }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.6)', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="glass pop-in" style={{ width: 'min(560px, 95vw)', maxHeight: '86vh', overflowY: 'auto', borderRadius: 18, padding: 26, boxShadow: `0 0 0 1px ${tint(g.violet, 0.25)}, 0 24px 60px -20px rgba(0,0,0,0.8)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Emblem size={44} />
          <div style={{ fontSize: 18, fontWeight: 800, color: g.head }}>The Therapion story</div>
          <button onClick={onClose} title="Close" className="clk" style={{ marginLeft: 'auto', background: 'transparent', border: `1px solid ${g.line}`, borderRadius: 9, padding: 6, color: g.dim, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
            <Icon name="x" size={14} />
          </button>
        </div>
        <P>
          Therapion started behind a real pharmacy counter, with a simple frustration: the tools that run a
          pharmacy don&apos;t think. They record sales, but they don&apos;t catch the interaction, the allergy,
          the pregnancy contraindication — the pharmacist carries all of that alone, on the busiest days,
          for every single basket.
        </P>
        <P>
          So we built one intelligence for the whole pharmacy. <b style={{ color: g.head }}>Therapion RX</b> puts
          a clinical safety engine inside the point of sale — every item checked against the patient&apos;s
          allergies, home medications and pregnancy status before it crosses the counter — with GDSP-grade
          inventory, a hash-chained audit trail, and the business numbers computed live from real dispensing.
        </P>
        <P>
          And because the next generation of pharmacists deserves better than static lecture slides,
          <b style={{ color: g.head }}> Therapion Academy</b> turns anonymised pharmacy patterns into teaching
          cases, zero-leakage exams graded on the server, and a formulary-grounded encyclopedia.
        </P>
        <P>
          Built in Jordan, engineered for Europe-grade privacy (GDPR), and aimed at one goal: the best
          pharmacy RX system and the best clinical case generator in the world.
        </P>
      </div>
    </div>
  );
}

export default function Landing({ theme, onToggleTheme, onEnter }) {
  const [story, setStory] = useState(false);
  return (
    <div
      className="grid-bg"
      style={{
        minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24,
        position: 'relative', overflow: 'hidden',
        background:
          'radial-gradient(1100px 600px at 50% -8%, rgba(155,92,255,.17), transparent 60%),' +
          'radial-gradient(800px 500px at 88% 100%, rgba(39,224,255,.09), transparent 55%),' +
          'radial-gradient(700px 460px at 4% 90%, rgba(255,46,166,.07), transparent 55%),' +
          'var(--bg)',
      }}
    >
      {/* drifting glow orbs */}
      <div style={{ position: 'absolute', width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle, rgba(75,109,255,0.14), transparent 65%)', top: '-6%', left: '8%', animation: 'orbDrift 9s ease-in-out infinite', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,46,166,0.12), transparent 65%)', bottom: '-4%', right: '6%', animation: 'orbDrift2 11s ease-in-out infinite', pointerEvents: 'none' }} />
      <div className="scanbox" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}><span className="scan" /></div>

      <div style={{ position: 'absolute', top: 18, right: 18, zIndex: 6 }}>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <div className="pop-in" style={{ textAlign: 'center', maxWidth: 760, position: 'relative' }}>
        <div className="floaty" style={{ display: 'inline-block' }}>
          <Emblem size={150} className="emblem-glow" />
        </div>
        <div className="orb brandword" style={{ fontSize: 46, fontWeight: 800, letterSpacing: 8, color: g.head, marginTop: 12 }}>THERAPION</div>
        <div style={{ fontSize: 11.5, letterSpacing: 4.5, color: g.magenta, fontWeight: 700, marginTop: 6 }}>RX · CLINICAL AI · ACADEMY</div>
        <div style={{ fontSize: 14.5, color: g.dim, marginTop: 14, lineHeight: 1.7, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>
          One intelligence for the whole pharmacy — safer dispensing at the counter, sharper business decisions in the back office, and a clinical academy that trains the next generation of pharmacists.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 36 }}>
          <EntryCard
            featured
            accent={g.magenta}
            grad={g.gPrimary}
            icon="zap"
            title="Therapion RX"
            desc="Pharmacy command center - POS with Rx AI safety, inventory and warehouse, sales, CRM and operations."
            onClick={() => onEnter('rx')}
          />
          <EntryCard
            accent={g.violet}
            grad={g.gViolet}
            icon="sparkles"
            title="Therapion AI Academy"
            desc="The educational brain - AI case generator, exam engine, encyclopedia and student training."
            onClick={() => onEnter('academy')}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 26 }}>
          {CHIPS.map((c) => (
            <Chip key={c.label} color={c.color} icon={c.icon}>{c.label}</Chip>
          ))}
        </div>

        <div style={{ marginTop: 20 }}>
          <GhostButton icon="sparkles" onClick={() => setStory(true)}>Get to know us - the Therapion story</GhostButton>
        </div>
      </div>

      {story && <StoryModal onClose={() => setStory(false)} />}
    </div>
  );
}
