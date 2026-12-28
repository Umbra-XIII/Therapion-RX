import { useState } from 'react';
import { g } from '../../theme.js';
import { Chip, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { AUDIT_TABS, SEV_COLOR } from '../../data/audit.js';
import { listAudit, listRedWarnings } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';
import { RedWarningHistory } from './RedWarnings.jsx';

const th = { textAlign: 'left', padding: '8px 10px', fontSize: 10, letterSpacing: 0.4, color: g.faint, fontWeight: 800, borderBottom: `1px solid ${g.line}`, whiteSpace: 'nowrap' };
const td = { padding: '8px 10px', fontSize: 12, color: g.text, borderBottom: `1px solid ${g.lineSoft}`, whiteSpace: 'nowrap' };
const faint = { fontSize: 12.5, color: g.faint, padding: '10px 2px' };

// light per-cell tinting for known tokens
function cellColor(v) {
  if (v === 'Rx' || v === 'JSON') return g.violet;
  if (v === 'OTC' || v === 'Completed') return g.green;
  if (v === 'Voided' || v === 'Critical') return g.red;
  if (/^\+/.test(v)) return g.teal;
  return undefined;
}

function RecordsTable({ tab }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
        <thead><tr>{tab.columns.map((c) => <th key={c} style={th}>{c}</th>)}</tr></thead>
        <tbody>
          {tab.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => {
                const col = cellColor(cell);
                return <td key={j} style={{ ...td, color: col || (j === 0 ? g.head : g.text), fontWeight: j === 0 || col ? 700 : 400 }}>{cell}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// risk enum (audit_risk) → the timeline's severity label/colour
function sevOf(risk) {
  if (risk === 'crit') return 'Override';
  if (risk === 'warn') return 'Sensitive';
  return 'Normal';
}

// map a live audit_log row into the timeline shape
function mapRow(e) {
  const ts = e.created_at ? new Date(e.created_at) : null;
  const time = ts ? ts.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
  return {
    act: e.action,
    sev: sevOf(e.risk),
    time,
    detail: e.detail || '',
    who: e.actor_name || 'System',
    hash: e.row_hash || null,
    seq: e.seq,
  };
}

function LogRow({ r }) {
  const color = SEV_COLOR[r.sev] || g.dim;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '11px 0', borderBottom: `1px solid ${g.lineSoft}` }}>
      <span style={{ width: 9, height: 9, borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}`, marginTop: 5, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{r.act}</span>
          <Chip color={color}>{r.sev}</Chip>
          {r.hash && (
            <span title={`SHA-256 row hash: ${r.hash}`} style={{ fontSize: 9.5, fontFamily: 'monospace', color: g.faint, padding: '2px 7px', borderRadius: 6, border: `1px solid ${g.line}` }}>
              #{r.hash.slice(0, 8)}
            </span>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 11, color: g.faint, fontVariantNumeric: 'tabular-nums' }}>{r.time}</span>
        </div>
        {r.detail && <div style={{ fontSize: 12.5, color: g.dim, marginTop: 3 }}>{r.detail}</div>}
        <div style={{ fontSize: 10.5, color: g.faint, marginTop: 2 }}>{r.who}</div>
      </div>
    </div>
  );
}

const loadRows = () => listAudit().then((data) => data.map(mapRow));
const loadNothing = () => Promise.resolve([]);

export default function Audit({ canAudit = true }) {
  const [tab, setTab] = useState(AUDIT_TABS[0].key);
  // swapping the fetch fn when canAudit flips triggers a refetch automatically
  const { data: rows, loading, error, retry: load } = useLoad(canAudit ? loadRows : loadNothing, []);
  const red = useLoad(canAudit ? listRedWarnings : loadNothing, []);
  const active = AUDIT_TABS.find((t) => t.key === tab) || AUDIT_TABS[0];

  if (!canAudit) {
    return (
      <>
        <CardHeader icon="fingerprint" eyebrow="COMPLIANCE" title="Audit Trail & QA AI" />
        <Card><div style={{ color: g.faint, padding: '8px 0' }}>Your role does not have audit access.</div></Card>
      </>
    );
  }

  return (
    <>
      <CardHeader icon="fingerprint" eyebrow="COMPLIANCE" title="Audit Trail & QA AI" right={<Chip color={g.green} icon="shield-check">Hash-chained · immutable</Chip>} />

      <RedWarningHistory rows={red.data} loading={red.loading} error={red.error} onRetry={red.retry} />

      <Card style={{ marginBottom: 16 }}>
        <CardHeader icon="database" eyebrow="DETAILED LOGS" title="Audit records" />
        <div style={{ fontSize: 11.5, color: g.faint, marginBottom: 12 }}>
          Sample records — these category views will read from the live sales / stock / audit tables as each module is wired. The immutable log below is already live.
        </div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 14 }}>
          {AUDIT_TABS.map((t) => {
            const on = t.key === tab;
            return (
              <span key={t.key} onClick={() => setTab(t.key)} className="clk" style={{ padding: '6px 12px', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: on ? g.ink : g.dim, background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}` }}>{t.label}</span>
            );
          })}
        </div>
        <RecordsTable tab={active} />
      </Card>

      <Card>
        <CardHeader
          icon="fingerprint" eyebrow="HASH-CHAINED" title="Immutable audit log"
          right={(
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Chip color={g.cyan}>{rows.length} entr{rows.length === 1 ? 'y' : 'ies'}</Chip>
              <GhostButton icon="refresh-cw" onClick={load}>Refresh</GhostButton>
            </div>
          )}
        />
        {error ? (
          <RetryNotice message={error} onRetry={load} />
        ) : loading ? (
          <div style={faint}>Loading audit log…</div>
        ) : rows.length === 0 ? (
          <div style={faint}>No audit entries yet — dispenses, overrides, stock moves, payroll runs and GDPR requests will appear here, each sealed into the SHA-256 hash chain.</div>
        ) : (
          rows.map((r, i) => <LogRow key={r.seq ?? i} r={r} />)
        )}
      </Card>
    </>
  );
}
