import { g } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Card } from '../../components/ui.jsx';

// Stand-in for RX modules that aren't built yet. Keeps every nav route
// navigable and on-brand; pass `note` for route-specific copy.
export default function ModulePlaceholder({ icon = 'sparkles', title, note }) {
  return (
    <Card variant="kpi" style={{ padding: 40, textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: 16, margin: '0 auto', background: g.gPrimary, display: 'grid', placeItems: 'center', color: g.ink, boxShadow: '0 10px 26px -8px rgba(155,92,255,0.6)' }}>
        <Icon name={icon} size={26} />
      </div>
      <div className="orb" style={{ fontSize: 20, fontWeight: 800, color: g.head, marginTop: 16 }}>{title}</div>
      <div style={{ fontSize: 13, color: g.dim, marginTop: 10, lineHeight: 1.6, maxWidth: 440, marginLeft: 'auto', marginRight: 'auto' }}>
        {note || 'This module is being migrated from the prototype into the new app. The shell and navigation are live — this screen lands in an upcoming pass.'}
      </div>
    </Card>
  );
}
