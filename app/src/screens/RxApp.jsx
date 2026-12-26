import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/shell/AppShell.jsx';
import Dashboard from './rx/Dashboard.jsx';
import DrugIntelligence from './rx/DrugIntelligence.jsx';
import POS from './rx/POS.jsx';
import PatientsCRM from './rx/PatientsCRM.jsx';
import Sales from './rx/Sales.jsx';
import Audit from './rx/Audit.jsx';
import Roles from './rx/Roles.jsx';
import Inventory from './rx/Inventory.jsx';
import Sourcing from './rx/Sourcing.jsx';
import Marketplace from './rx/Marketplace.jsx';
import Payroll from './rx/Payroll.jsx';
import Settings from './rx/Settings.jsx';
import ModulePlaceholder from './rx/ModulePlaceholder.jsx';
import { RX_NAV } from '../data/nav.js';
import { allowedNav, DEFAULT_PERMS } from '../data/perms.js';
import { getRolePermissions, countPregnantPatients } from '../lib/db.js';

// Therapion RX: the signed-in pharmacy app. Holds the active route and renders
// the matching module inside the shell. The sidebar nav is filtered by the
// signed-in role's module permissions, read live from the role_permissions table
// (DEFAULT_PERMS until that fetch returns).
export default function RxApp({ session, theme, onToggleTheme, onSignOut }) {
  const [perms, setPerms] = useState(DEFAULT_PERMS);
  const [pregFlags, setPregFlags] = useState(0); // live header chip (0 = hidden)
  useEffect(() => {
    getRolePermissions().then(setPerms).catch((e) => console.error('getRolePermissions failed', e));
    countPregnantPatients().then(setPregFlags).catch(() => {}); // roles without patient access just hide the chip
  }, []);
  const allowed = useMemo(() => allowedNav(session?.role, perms), [session, perms]);
  const items = useMemo(() => RX_NAV.filter((n) => allowed.has(n.key)), [allowed]);

  const [route, setRoute] = useState('dashboard');
  const navigate = (key) => { if (allowed.has(key)) setRoute(key); };

  const active = items.find((n) => n.key === route) || items[0];
  const effectiveRoute = allowed.has(route) ? route : 'dashboard';
  const canAudit = allowed.has('audit');

  let content;
  if (effectiveRoute === 'dashboard') {
    content = <Dashboard session={session} onNavigate={navigate} />;
  } else if (effectiveRoute === 'drugs') {
    content = <DrugIntelligence />;
  } else if (effectiveRoute === 'pos') {
    content = <POS session={session} />;
  } else if (effectiveRoute === 'patients') {
    content = <PatientsCRM />;
  } else if (effectiveRoute === 'sales') {
    content = <Sales />;
  } else if (effectiveRoute === 'audit') {
    content = <Audit canAudit={canAudit} />;
  } else if (effectiveRoute === 'roles') {
    content = <Roles />;
  } else if (effectiveRoute === 'inventory') {
    content = <Inventory session={session} />;
  } else if (effectiveRoute === 'sourcing') {
    content = <Sourcing />;
  } else if (effectiveRoute === 'marketplace') {
    content = <Marketplace />;
  } else if (effectiveRoute === 'phbusiness') {
    content = <ModulePlaceholder icon="briefcase" title="Ph Business" note="Reserved for the Ph Business suite — the founder's specs land here in a later wave." />;
  } else if (effectiveRoute === 'settings') {
    content = <Settings session={session} />;
  } else if (effectiveRoute === 'payroll') {
    content = <Payroll />;
  } else {
    content = <ModulePlaceholder icon={active?.icon} title={active?.label} />;
  }

  return (
    <AppShell
      session={session}
      items={items}
      activeKey={effectiveRoute}
      onNavigate={navigate}
      onSignOut={onSignOut}
      theme={theme}
      onToggleTheme={onToggleTheme}
      pregnancyFlags={pregFlags}
    >
      {content}
    </AppShell>
  );
}
