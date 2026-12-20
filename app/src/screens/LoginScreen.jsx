import { useState } from 'react';
import { g, tint } from '../theme.js';
import Icon from '../components/Icon.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { Emblem, Chip, BackButton, PrimaryButton } from '../components/atoms.jsx';
import { recordSignin, lastSignins, formatSignin } from '../lib/signins.js';
import { signIn, signOut, getMyStaff, getMyAcademyMember } from '../lib/db.js';

export default function LoginScreen({
  app,
  theme, onToggleTheme, onBack, onSuccess,
  wordmark, wordmarkSize = 40, wordmarkSpacing = 6, subtitle,
  roles, accent = g.violet, glowTint, buttonLabel, footer,
  placeholder = '••••••••••', showSignins = false, chips = [],
}) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signins = showSignins ? lastSignins(4) : [];

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !pw) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), pw);
      const member = app === 'rx' ? await getMyStaff() : await getMyAcademyMember();
      if (!member) {
        await signOut();
        setError(`Signed in, but no ${app === 'rx' ? 'staff' : 'Academy'} record is linked to this account yet. Ask the owner to link it.`);
        setBusy(false);
        return;
      }
      const label = roles.find((r) => r.key === member.role)?.label || member.role;
      recordSignin({ app, role: label, name: member.full_name });
      onSuccess({ app, role: member.role, label, name: member.full_name });
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh', display: 'grid', placeItems: 'center', position: 'relative',
        overflow: 'hidden', padding: 24,
        background: `radial-gradient(1200px 600px at 50% -10%, ${glowTint || tint(accent, 0.16)}, transparent 60%), var(--bg)`,
      }}
    >
      <div style={{ position: 'absolute', top: 18, left: 18, zIndex: 6 }}><BackButton onClick={onBack} /></div>
      <div style={{ position: 'absolute', top: 18, right: 18, zIndex: 6 }}><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div>
      <div className="scanbox" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}><span className="scan" /></div>

      <div style={{ position: 'relative', width: 'min(440px, 94vw)' }}>
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div className="floaty" style={{ display: 'inline-block' }}><Emblem size={96} /></div>
          <div className="orb" style={{ fontSize: wordmarkSize, fontWeight: 800, letterSpacing: wordmarkSpacing, color: g.head, marginTop: 8 }}>{wordmark}</div>
          <div style={{ fontSize: 12, letterSpacing: 4, color: g.dim, fontWeight: 500, marginTop: 4 }}>{subtitle}</div>
        </div>

        <div className="glass" style={{ borderRadius: 18, padding: 22, position: 'relative', overflow: 'hidden', boxShadow: '0 0 0 1px rgba(155,92,255,0.18), 0 18px 40px -22px rgba(155,92,255,0.55)' }}>
          <label style={{ display: 'block', marginBottom: 14 }}>
            <div style={{ fontSize: 11.5, color: g.dim, fontWeight: 600, marginBottom: 6, letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon name="mail" size={13} />Email
            </div>
            <input
              type="email"
              placeholder="you@therapion.com"
              value={email}
              autoComplete="username"
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
              style={{ width: '100%', padding: '10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${error ? g.red : g.line}`, color: g.text, fontSize: 13.5, transition: 'border-color 0.18s' }}
            />
          </label>

          <label style={{ display: 'block' }}>
            <div style={{ fontSize: 11.5, color: g.dim, fontWeight: 600, marginBottom: 6, letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon name="lock" size={13} />Password
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                placeholder={placeholder}
                value={pw}
                autoComplete="current-password"
                onChange={(e) => { setPw(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                style={{ width: '100%', padding: '10px 40px 10px 13px', borderRadius: 11, background: g.fill, border: `1px solid ${error ? g.red : g.line}`, color: g.text, fontSize: 13.5, transition: 'border-color 0.18s' }}
              />
              <span onClick={() => setShowPw((s) => !s)} className="clk" style={{ position: 'absolute', right: 12, top: 11, color: g.dim }}>
                <Icon name={showPw ? 'eye-off' : 'eye'} size={16} />
              </span>
            </div>
          </label>

          {error && (
            <div style={{ marginTop: 8, fontSize: 11.5, color: g.red, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon name="alert-circle" size={13} />{error}
            </div>
          )}

          {chips.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '13px 0 16px', fontSize: 11.5, color: g.dim, flexWrap: 'wrap' }}>
              {chips.map((c) => <Chip key={c.label} color={c.color} icon={c.icon}>{c.label}</Chip>)}
            </div>
          )}

          {signins.length > 0 && (
            <div style={{ margin: '14px 0' }}>
              <div style={{ fontSize: 11, color: g.faint, fontWeight: 600, letterSpacing: 0.3, marginBottom: 6 }}>LAST SIGN-INS</div>
              {signins.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 11, padding: '3px 0' }}>
                  <span style={{ color: g.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name} <span style={{ color: g.faint }}>· {s.role}</span></span>
                  <span style={{ color: g.faint, whiteSpace: 'nowrap' }}>{formatSignin(s.ts)}</span>
                </div>
              ))}
            </div>
          )}

          <PrimaryButton
            full
            onClick={submit}
            disabled={busy}
            style={chips.length === 0 && signins.length === 0 ? { marginTop: 14 } : undefined}
          >
            {busy ? 'Signing in…' : buttonLabel}
          </PrimaryButton>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 11, color: g.faint }}>{footer}</div>
      </div>
    </div>
  );
}
