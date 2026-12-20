import { useEffect, useState } from 'react';
import { g } from './theme.js';
import Landing from './screens/Landing.jsx';
import RxLogin from './screens/RxLogin.jsx';
import AcademyLogin from './screens/AcademyLogin.jsx';
import RxApp from './screens/RxApp.jsx';
import AcademyApp from './screens/AcademyApp.jsx';
import { RX_ROLES, ACADEMY_ROLES } from './data/roles.js';
import { isSupabaseConfigured } from './lib/supabase.js';
import { getSession, onAuthChange, getMyStaff, getMyAcademyMember, signOut } from './lib/db.js';
import { resetInventory } from './lib/inventory.js';
import { storageGet, storageSet, storageRemove } from './lib/storage.js';

// Rebuild the {app, role, label, name} session shape the screens expect from a
// raw staff/academy_members row. Role is authoritative from the DB; the label is
// just a display lookup (data/roles.js).
function buildSession(app, member) {
  const roles = app === 'rx' ? RX_ROLES : ACADEMY_ROLES;
  const label = roles.find((r) => r.key === member.role)?.label || member.role;
  return { app, role: member.role, label, name: member.full_name };
}

// Top-level view machine. Real client-side routing arrives with the app shell;
// for now the entry flow (landing → login → signed-in) is a small state machine.
export default function App() {
  const [theme, setTheme] = useState(() => storageGet('thp_theme') || 'dark');
  const [view, setView] = useState('landing'); // landing | rx-login | academy-login | app
  const [session, setSession] = useState(null);
  const [restoring, setRestoring] = useState(true); // checking for a persisted Supabase session

  useEffect(() => {
    storageSet('thp_theme', theme);
  }, [theme]);

  // On load, restore a persisted Supabase session (the client keeps the token in
  // localStorage) so a refresh doesn't drop the user back to the landing page.
  // The DB is authoritative for role, so we re-resolve membership rather than
  // trusting any stored copy. `thp_app` remembers which side they used last (a
  // person can be both staff and an Academy member).
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      if (!isSupabaseConfigured) { setRestoring(false); return; }
      try {
        const sess = await getSession();
        if (!sess) return;
        const preferred = storageGet('thp_app') === 'academy' ? 'academy' : 'rx';
        const order = preferred === 'rx' ? ['rx', 'academy'] : ['academy', 'rx'];
        let restored = null;
        for (const app of order) {
          const member = app === 'rx' ? await getMyStaff() : await getMyAcademyMember();
          if (member) { restored = buildSession(app, member); break; }
        }
        if (cancelled) return;
        if (restored) {
          setSession(restored);
          setView('app');
        } else {
          // Valid token but no linked membership — don't leave a half-signed-in state.
          try { await signOut(); } catch { /* ignore */ }
        }
      } catch (e) {
        console.error('session restore failed', e);
      } finally {
        if (!cancelled) setRestoring(false);
      }
    }
    restore();
    return () => { cancelled = true; };
  }, []);

  // React to sign-out / token expiry from anywhere (this tab, another tab, or the
  // server revoking the session). Login is handled directly in onSuccess, so we
  // only act on the session becoming null.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const { data } = onAuthChange((sess) => {
      if (!sess) {
        resetInventory();
        setSession(null);
        setView('landing');
      }
    });
    return () => data?.subscription?.unsubscribe();
  }, []);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const onEnter = (app) => setView(app === 'rx' ? 'rx-login' : 'academy-login');
  const onBack = () => setView('landing');
  const onSuccess = (s) => {
    storageSet('thp_app', s.app); // remember the side for next refresh
    setSession(s);
    setView('app');
  };
  const onSignOut = async () => {
    try { await signOut(); } catch { /* still clear local state below */ }
    resetInventory();
    storageRemove('thp_app');
    setSession(null);
    setView('landing');
  };

  const chrome = { theme, onToggleTheme: toggleTheme };

  let screen;
  if (restoring) {
    screen = (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: g.dim, fontSize: 13, letterSpacing: 1 }}>
        Restoring session…
      </div>
    );
  } else if (view === 'landing') {
    screen = <Landing {...chrome} onEnter={onEnter} />;
  } else if (view === 'rx-login') {
    screen = <RxLogin {...chrome} onBack={onBack} onSuccess={onSuccess} />;
  } else if (view === 'academy-login') {
    screen = <AcademyLogin {...chrome} onBack={onBack} onSuccess={onSuccess} />;
  } else if (session?.app === 'rx') {
    screen = <RxApp session={session} {...chrome} onSignOut={onSignOut} />;
  } else {
    screen = <AcademyApp session={session} {...chrome} onSignOut={onSignOut} />;
  }

  return (
    <div className={`thp${theme === 'light' ? ' theme-light' : ''}`} style={{ minHeight: '100vh' }}>
      {screen}
    </div>
  );
}
