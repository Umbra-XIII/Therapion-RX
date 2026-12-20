import { useMemo, useState } from 'react';
import AppShell from '../components/shell/AppShell.jsx';
import CaseGenerator from './academy/CaseGenerator.jsx';
import ExamEngine from './academy/ExamEngine.jsx';
import Encyclopedia from './academy/Encyclopedia.jsx';
import MyCases from './academy/MyCases.jsx';
import ModulePlaceholder from './rx/ModulePlaceholder.jsx';
import { ACADEMY_NAV } from '../data/academy-nav.js';

// Therapion AI Academy: the signed-in education app. Same shell as RX, with the
// academy nav filtered by role (Academic gets Encyclopedia; Student does not).
// Modules are placeholders until they're migrated.
export default function AcademyApp({ session, theme, onToggleTheme, onSignOut }) {
  const items = useMemo(() => ACADEMY_NAV.filter((n) => n.roles.includes(session?.role)), [session]);
  const [route, setRoute] = useState(items[0]?.key || 'cases');

  const active = items.find((n) => n.key === route) || items[0];

  let content;
  if (route === 'cases') content = <CaseGenerator />;
  else if (route === 'exams') content = <ExamEngine session={session} />;
  else if (route === 'encyclopedia') content = <Encyclopedia />;
  else if (route === 'mycases') content = <MyCases />;
  else content = <ModulePlaceholder icon={active?.icon} title={active?.label} />;

  return (
    <AppShell
      session={session}
      items={items}
      activeKey={route}
      onNavigate={setRoute}
      onSignOut={onSignOut}
      theme={theme}
      onToggleTheme={onToggleTheme}
      pregnancyFlags={0}
    >
      {content}
    </AppShell>
  );
}
