import Header from './Header.jsx';

// Top-nav layout: a sticky header (glowing logo + module nav pills + user) over a
// full-width content column. (Replaces the old left sidebar; the page scrolls
// under the sticky header.)
export default function AppShell({ session, items, activeKey, onNavigate, onSignOut, theme, onToggleTheme, pregnancyFlags = 0, children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(1100px 500px at 80% -5%, rgba(75,109,255,.10), transparent 55%), radial-gradient(900px 500px at 0% 100%, rgba(255,46,166,.08), transparent 55%), var(--bg)' }}>
      <Header
        items={items}
        activeKey={activeKey}
        onNavigate={onNavigate}
        session={session}
        onSignOut={onSignOut}
        theme={theme}
        onToggleTheme={onToggleTheme}
        pregnancyFlags={pregnancyFlags}
      />
      <main style={{ padding: '22px 22px 60px', maxWidth: 1360, margin: '0 auto' }}>{children}</main>
    </div>
  );
}
