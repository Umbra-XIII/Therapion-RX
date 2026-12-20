import { g } from '../../theme.js';
import Icon from '../Icon.jsx';
import { Chip, Emblem } from '../atoms.jsx';
import ThemeToggle from '../ThemeToggle.jsx';

// Top navigation bar. Two tiers on one sticky surface:
//   row 1 — the glowing emblem (top-left) + status chips + theme + the signed-in
//           user and sign-out
//   row 2 — the module nav as pressable pills (active = brand gradient + glow)
// Replaces the old sidebar + hamburger; every module is one click away.
export default function Header({ items, activeKey, onNavigate, session, onSignOut, theme, onToggleTheme, pregnancyFlags = 0 }) {
  const initial = (session?.name || session?.label || '?').trim().charAt(0).toUpperCase();

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, background: g.glass, backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderBottom: `1px solid ${g.line}` }}>
      {/* row 1 — brand + user */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 20px 9px' }}>
        <Emblem size={40} className="emblem-glow" />
        <div style={{ flex: 1, minWidth: 0 }} />

        {pregnancyFlags > 0 && (
          <Chip color={g.magenta} icon="baby" style={{ flexShrink: 0 }}>{pregnancyFlags} pregnancy flag{pregnancyFlags > 1 ? 's' : ''}</Chip>
        )}
        <Chip className="hdr-ai" color={g.violet} icon="cpu" style={{ flexShrink: 0 }}>AI online</Chip>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} label style={{ flexShrink: 0 }} />

        {/* signed-in user + sign out */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '5px 8px 5px 5px', borderRadius: 12, background: g.fill, border: `1px solid ${g.line}`, flexShrink: 0 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: g.gPrimary, display: 'grid', placeItems: 'center', color: g.ink, fontWeight: 800, fontSize: 13, flexShrink: 0 }}>{initial}</div>
          <div className="hdr-user" style={{ minWidth: 0, maxWidth: 150 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: g.head, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{session?.name || session?.label}</div>
            <div style={{ fontSize: 10, color: g.faint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{session?.label}</div>
          </div>
          <button onClick={onSignOut} title="Sign out" className="clk" style={{ background: 'transparent', border: 'none', color: g.dim, cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 3, flexShrink: 0 }}>
            <Icon name="log-out" size={16} />
          </button>
        </div>
      </div>

      {/* row 2 — module nav pills */}
      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '0 20px 12px' }}>
        {items.map((it) => {
          const active = it.key === activeKey;
          return (
            <button
              key={it.key}
              type="button"
              onClick={() => onNavigate(it.key)}
              title={it.label}
              aria-current={active ? 'page' : undefined}
              className={`navpill clk${active ? ' active' : ''}`}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '8px 14px', borderRadius: 12, fontSize: 13, fontWeight: 700,
                cursor: 'pointer', whiteSpace: 'nowrap',
                color: active ? g.ink : g.dim,
                background: active ? g.gPrimary : g.fill,
                border: `1px solid ${active ? 'transparent' : g.line}`,
                boxShadow: active ? '0 8px 20px -8px rgba(155,92,255,0.6)' : 'none',
              }}
            >
              <Icon name={it.icon} size={16} />
              <span>{it.short || it.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
