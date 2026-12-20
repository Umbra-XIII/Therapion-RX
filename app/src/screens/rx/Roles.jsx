import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, PrimaryButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { PERM_MODULES, PERM_ROLES } from '../../data/perms.js';
import { getRolePermissions, saveRolePermissions } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';

// DB matrix -> { roleKey: Set(moduleKeys) } for the editable grid
const loadMatrix = () => getRolePermissions().then((m) => {
  const out = {};
  PERM_ROLES.forEach((r) => { out[r.key] = new Set(m[r.key] || []); });
  return out;
});

function Cell({ on, locked, onToggle }) {
  if (locked) {
    return (
      <span title="Locked" style={{ display: 'inline-grid', placeItems: 'center', width: 30, height: 26, borderRadius: 8, background: on ? tint(g.violet, 0.18) : g.fill, border: `1px solid ${g.lineSoft}`, color: on ? g.violet : g.faint, opacity: 0.7 }}>
        <Icon name={on ? 'check' : 'x'} size={13} />
      </span>
    );
  }
  return (
    <span onClick={onToggle} className="clk" title="Toggle access" style={{ display: 'inline-grid', placeItems: 'center', width: 30, height: 26, borderRadius: 8, cursor: 'pointer', background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}`, color: on ? g.ink : 'transparent' }}>
      <Icon name="check" size={13} />
    </span>
  );
}

export default function Roles() {
  const { data: perms, setData: setLocal, loading, error, retry: load } = useLoad(loadMatrix, null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const isLocked = (roleKey, mod) => roleKey === 'owner' || (mod.mgmt && roleKey !== 'owner');
  const isOn = (roleKey, mod) => roleKey === 'owner' || (perms?.[roleKey]?.has(mod.key) ?? false);

  const toggle = (roleKey, mod) => {
    if (isLocked(roleKey, mod)) return;
    setLocal((prev) => {
      const next = { ...prev, [roleKey]: new Set(prev[roleKey]) };
      next[roleKey].has(mod.key) ? next[roleKey].delete(mod.key) : next[roleKey].add(mod.key);
      return next;
    });
  };

  const save = async () => {
    const out = {};
    PERM_ROLES.forEach((r) => { out[r.key] = [...perms[r.key]]; });
    out.owner = PERM_MODULES.map((m) => m.key);
    setSaving(true);
    try {
      await saveRolePermissions(out);
      setToast('Module access saved to the database — applies on each role’s next sign-in.');
    } catch (e) {
      console.error('saveRolePermissions failed', e);
      setToast(`Could not save: ${e.message || 'request failed'}.`);
    } finally {
      setSaving(false);
      setTimeout(() => setToast(''), 4000);
    }
  };

  return (
    <>
      <CardHeader icon="shield-check" eyebrow="ACCESS CONTROL" title="Roles & Access" right={<Chip color={g.violet} icon="shield-check">Enforced on the sidebar nav</Chip>} />

      <Card>
        <CardHeader icon="users" eyebrow="MODULE ACCESS (ENFORCED)" title="Who can open what" />
        <div style={{ fontSize: 12, color: g.faint, marginBottom: 14, lineHeight: 1.5 }}>
          Owner toggles which modules each role can open. <b style={{ color: g.dim }}>Dashboard</b> is always visible; the Owner column and <b style={{ color: g.dim }}>Roles &amp; Access</b> (management) are locked. Stored in the database (RLS: owner-only); changes apply on each role’s next sign-in.
        </div>

        {error ? (
          <RetryNotice message={error} onRetry={load} />
        ) : loading || !perms ? (
          <div style={{ fontSize: 12.5, color: g.faint, padding: '10px 2px' }}>Loading access matrix…</div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', minWidth: 640 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '8px 12px 8px 0', fontSize: 10.5, color: g.faint, fontWeight: 800, letterSpacing: 0.4 }}>MODULE</th>
                    {PERM_ROLES.map((r) => (
                      <th key={r.key} style={{ padding: '8px 6px', fontSize: 10.5, color: r.key === 'owner' ? g.violet : g.faint, fontWeight: 800, letterSpacing: 0.4, textAlign: 'center', whiteSpace: 'nowrap' }}>{r.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERM_MODULES.map((mod) => (
                    <tr key={mod.key}>
                      <td style={{ padding: '6px 12px 6px 0', fontSize: 12.5, fontWeight: 700, color: g.head, whiteSpace: 'nowrap', borderTop: `1px solid ${g.lineSoft}` }}>
                        {mod.label}{mod.mgmt && <span style={{ color: g.faint, fontWeight: 500 }}> · mgmt</span>}
                      </td>
                      {PERM_ROLES.map((r) => (
                        <td key={r.key} style={{ padding: '6px', textAlign: 'center', borderTop: `1px solid ${g.lineSoft}` }}>
                          <Cell on={isOn(r.key, mod)} locked={isLocked(r.key, mod)} onToggle={() => toggle(r.key, mod)} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 16 }}>
              <PrimaryButton icon="check" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save access matrix'}</PrimaryButton>
            </div>
          </>
        )}
      </Card>

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(g.green, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9 }}>
          <Icon name="check" size={16} style={{ color: g.green }} />{toast}
        </div>
      )}
    </>
  );
}
