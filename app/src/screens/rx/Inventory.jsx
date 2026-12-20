import { useEffect, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton, PrimaryButton, IconTile } from '../../components/atoms.jsx';
import { Card, CardHeader, StatusBadge } from '../../components/ui.jsx';
import { INSPECTION_CHECKS } from '../../data/inventory.js';
import { useInventory, refreshInventory, dispatchStock, receiveStock, disposeStock, expiryStatus, stockStatus, storageOf, monthsToExpiry } from '../../lib/inventory.js';

const EXP_COLOR = { EXPIRED: g.red, '< 1 MONTH': g.orange, '< 3 MONTHS': g.amber, OK: g.green };
const STATUS_COLOR = { OUT: g.red, LOW: g.amber, OK: g.green };
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 10, letterSpacing: 0.4, color: g.faint, fontWeight: 800, borderBottom: `1px solid ${g.line}`, whiteSpace: 'nowrap' };
const td = { padding: '9px 10px', fontSize: 12.5, color: g.text, borderBottom: `1px solid ${g.lineSoft}`, whiteSpace: 'nowrap' };
const field = { padding: '8px 11px', borderRadius: 9, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13 };

// Suppliers & PO moved to its own module (Sourcing) in wave 1.
const TABS = [
  { key: 'stock', label: 'All stock' },
  { key: 'dispatch', label: 'Dispatch' },
  { key: 'receive', label: 'Receiving' },
  { key: 'expiring', label: 'Expiring & Quarantine' },
];

function GdspNote({ children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 12px', borderRadius: 11, background: tint(g.cyan, 0.08), border: `1px solid ${tint(g.cyan, 0.25)}`, marginBottom: 14, fontSize: 12, color: g.dim, lineHeight: 1.5 }}>
      <Icon name="shield-check" size={15} style={{ color: g.cyan, flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  );
}

/* ---------- All stock ---------- */
function AllStock({ inv }) {
  const rows = [...inv].sort((a, b) => monthsToExpiry(a.expiry) - monthsToExpiry(b.expiry));
  return (
    <Card>
      <CardHeader icon="boxes" eyebrow="GDSP · FEFO" title="All stock" right={<Chip color={g.violet}>{inv.length} SKUs</Chip>} />
      <GdspNote>Sorted earliest-expiry first (<b>FEFO</b>). Expired batches are quarantined and excluded from dispatch.</GdspNote>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
          <thead><tr><th style={th}>Drug</th><th style={th}>Batch</th><th style={th}>Storage</th><th style={th}>Expiry</th><th style={th}>Shelf</th><th style={th}>WH</th><th style={th}>Total</th><th style={th}>Min</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {rows.map((d) => {
              const es = expiryStatus(d.expiry);
              const ss = stockStatus(d);
              return (
                <tr key={d.id}>
                  <td style={{ ...td, color: g.head, fontWeight: 700 }}>{d.brand} <span style={{ color: g.faint, fontWeight: 400 }}>{d.strength}</span></td>
                  <td style={{ ...td, color: g.dim }}>{d.batch}</td>
                  <td style={{ ...td, color: g.faint, fontSize: 11 }}>{storageOf(d)}</td>
                  <td style={td}><StatusBadge color={EXP_COLOR[es]}>{d.expiry}{es !== 'OK' ? ` · ${es}` : ''}</StatusBadge></td>
                  <td style={{ ...td, fontWeight: 700, color: g.head }}>{d.shelfQty}</td>
                  <td style={{ ...td, fontWeight: 700, color: g.cyan }}>{d.whQty}</td>
                  <td style={td}>{d.shelfQty + d.whQty}</td>
                  <td style={{ ...td, color: g.faint }}>{d.min}</td>
                  <td style={td}><StatusBadge color={STATUS_COLOR[ss]}>{ss}</StatusBadge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* ---------- Dispatch (WH → shelf) ---------- */
function Dispatch({ inv, who, flash }) {
  const [qty, setQty] = useState({});
  const setQ = (id, v) => setQty((p) => ({ ...p, [id]: v }));
  const doDispatch = async (d) => {
    const n = Number(qty[d.id] || 1);
    const r = await dispatchStock({ id: d.id, qty: n, qaBy: who });
    if (!r.ok) { flash(r.msg, true); return; }
    setQ(d.id, '');
    flash(`Dispatched ${r.moved} × ${d.brand} (WH → shelf). QA: ${who}.`);
  };
  return (
    <Card>
      <CardHeader icon="arrow-right-left" eyebrow="WAREHOUSE → PHARMACY" title="Dispatch stock" />
      <GdspNote>Moves units from warehouse to the pharmacy shelf and decrements WH live. <b>FEFO</b>: dispatch the earliest-expiry batch first. Expired stock is quarantined (dispatch blocked). Every move is QA-signed and written to the audit log.</GdspNote>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
          <thead><tr><th style={th}>Drug</th><th style={th}>Batch · expiry</th><th style={th}>Warehouse</th><th style={th}></th><th style={th}>Shelf</th><th style={th}>Min</th><th style={th}>Dispatch qty</th><th style={th}></th></tr></thead>
          <tbody>
            {inv.map((d) => {
              const expired = expiryStatus(d.expiry) === 'EXPIRED';
              return (
                <tr key={d.id}>
                  <td style={{ ...td, color: g.head, fontWeight: 700 }}>{d.brand} <span style={{ color: g.faint, fontWeight: 400 }}>{d.strength}</span></td>
                  <td style={{ ...td, color: g.faint, fontSize: 11 }}>{d.batch} · {d.expiry}</td>
                  <td style={{ ...td, fontWeight: 800, color: g.cyan, fontSize: 14 }}>{d.whQty}</td>
                  <td style={{ ...td, color: g.faint }}><Icon name="arrow-right" size={14} /></td>
                  <td style={{ ...td, fontWeight: 800, color: g.head, fontSize: 14 }}>{d.shelfQty}{d.shelfQty < d.min && <span style={{ color: g.amber, fontSize: 10, fontWeight: 700 }}> low</span>}</td>
                  <td style={{ ...td, color: g.faint }}>{d.min}</td>
                  <td style={td}>
                    {expired ? <StatusBadge color={g.red}>QUARANTINED</StatusBadge> : (
                      <input type="number" min="1" max={d.whQty} value={qty[d.id] ?? ''} placeholder="1" onChange={(e) => setQ(d.id, e.target.value)} style={{ ...field, width: 70 }} />
                    )}
                  </td>
                  <td style={td}>
                    {!expired && <GhostButton icon="truck" onClick={() => doDispatch(d)} style={{ opacity: d.whQty > 0 ? 1 : 0.45, pointerEvents: d.whQty > 0 ? 'auto' : 'none' }}>Dispatch</GhostButton>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* ---------- Receiving (GDSP inspection) ---------- */
function Receiving({ inv, flash }) {
  const [id, setId] = useState('');
  const [qty, setQty] = useState('');
  const [batch, setBatch] = useState('');
  const [checks, setChecks] = useState({});
  // default to the first drug until one is picked (the catalog can load after mount)
  const selectedId = id || inv[0]?.id || '';
  const item = inv.find((d) => d.id === selectedId);
  const allPass = INSPECTION_CHECKS.every((c) => checks[c.key]);

  const submit = async () => {
    if (!item || !(Number(qty) > 0)) { flash('Select a drug and enter a quantity first.', true); return; }
    const r = await receiveStock({ id: selectedId, qty: Number(qty), batch, passed: allPass });
    if (!r.ok) { flash(r.msg, true); return; }
    flash(r.quarantined ? `Quarantined ${qty} × ${item.brand} — failed GDSP inspection.` : `Received ${qty} × ${item.brand} into warehouse (inspection passed).`, r.quarantined);
    setQty(''); setBatch(''); setChecks({});
  };

  return (
    <Card>
      <CardHeader icon="clipboard-check" eyebrow="GOODS-IN · GDSP" title="Receiving inspection" />
      <GdspNote>Incoming stock is inspected on arrival. Stock only enters dispensable warehouse quantity when <b>all checks pass</b>; otherwise it is quarantined pending review.</GdspNote>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10, marginBottom: 12 }} className="two-col">
        <label><div style={lbl}>Drug</div>
          <select value={selectedId} onChange={(e) => setId(e.target.value)} style={{ ...field, width: '100%', appearance: 'none' }}>
            {inv.map((d) => <option key={d.id} value={d.id}>{d.brand} {d.strength} — {d.supplier}</option>)}
          </select>
        </label>
        <label><div style={lbl}>Quantity</div><input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 120" style={{ ...field, width: '100%' }} /></label>
        <label><div style={lbl}>Batch</div><input value={batch} onChange={(e) => setBatch(e.target.value)} placeholder={item?.batch} style={{ ...field, width: '100%' }} /></label>
      </div>
      <div style={{ display: 'grid', gap: 7, marginBottom: 14 }}>
        {INSPECTION_CHECKS.map((c) => (
          <label key={c.key} className="clk" style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5, color: g.dim, cursor: 'pointer' }}>
            <span onClick={() => setChecks((p) => ({ ...p, [c.key]: !p[c.key] }))} style={{ width: 22, height: 22, borderRadius: 7, display: 'grid', placeItems: 'center', background: checks[c.key] ? g.green : g.fill, border: `1px solid ${checks[c.key] ? g.green : g.line}`, color: g.ink, flexShrink: 0 }}>
              {checks[c.key] && <Icon name="check" size={13} />}
            </span>
            {c.label}
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {allPass
          ? <PrimaryButton icon="package" onClick={submit} style={{ opacity: qty ? 1 : 0.5 }}>Receive into warehouse</PrimaryButton>
          : <button onClick={submit} className="clk" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 18px', borderRadius: 12, fontWeight: 700, fontSize: 13.5, color: g.ink, background: g.gHot, border: 'none', cursor: 'pointer', opacity: qty ? 1 : 0.6 }}><Icon name="triangle-alert" size={16} />Quarantine (inspection failed)</button>}
        <span style={{ fontSize: 11.5, color: g.faint }}>{allPass ? 'All checks passed.' : `${INSPECTION_CHECKS.filter((c) => checks[c.key]).length}/${INSPECTION_CHECKS.length} checks passed — will quarantine.`}</span>
      </div>
    </Card>
  );
}
const lbl = { fontSize: 11, color: g.faint, fontWeight: 700, marginBottom: 5, letterSpacing: 0.3 };

/* ---------- Expiring & Quarantine ---------- */
function Expiring({ inv, flash }) {
  const flagged = inv.filter((d) => expiryStatus(d.expiry) !== 'OK' || d.quarantined > 0)
    .sort((a, b) => monthsToExpiry(a.expiry) - monthsToExpiry(b.expiry));
  return (
    <Card>
      <CardHeader icon="triangle-alert" eyebrow="GDSP · FEFO" title="Expiring & quarantine" right={<Chip color={g.amber}>{flagged.length} flagged</Chip>} />
      <GdspNote>Earliest-expiry first. <b>Expired</b> stock is quarantined and must be written off (documented disposal). Short-dated stock should be prioritised or returned.</GdspNote>
      <div style={{ display: 'grid', gap: 8 }}>
        {flagged.map((d) => {
          const es = expiryStatus(d.expiry);
          const expired = es === 'EXPIRED';
          return (
            <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px', borderRadius: 12, background: expired ? tint(g.red, 0.08) : g.fill, border: `1px solid ${expired ? tint(g.red, 0.3) : g.line}` }}>
              <IconTile icon="pill" grad={expired ? g.gHot : g.gViolet} size={34} radius={10} iconSize={16} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{d.brand} {d.strength}</div>
                <div style={{ fontSize: 11, color: g.faint }}>batch {d.batch} · exp {d.expiry} · shelf {d.shelfQty} · WH {d.whQty}{d.quarantined ? ` · quarantined ${d.quarantined}` : ''}</div>
              </div>
              <StatusBadge color={EXP_COLOR[es]}>{es}</StatusBadge>
              {expired
                ? <GhostButton icon="trash" onClick={async () => { const r = await disposeStock({ id: d.id }); flash(r.ok ? `Wrote off ${d.brand} (batch ${d.batch}) — logged to audit.` : (r.msg || 'Write-off failed.'), true); }}>Write off</GhostButton>
                : <span style={{ fontSize: 11, color: g.faint, width: 110, textAlign: 'right' }}>prioritise / return</span>}
            </div>
          );
        })}
        {flagged.length === 0 && <div style={{ color: g.faint, fontSize: 12.5 }}>No expiring or quarantined stock.</div>}
      </div>
    </Card>
  );
}

/* ---------- screen ---------- */
export default function Inventory({ session }) {
  const inv = useInventory();
  // stale-while-revalidate: paint the cached catalog, refetch in the background —
  // stock can change outside this screen (e.g. a POS dispense decrements the shelf)
  useEffect(() => { refreshInventory(); }, []);
  const [tab, setTab] = useState('stock');
  const [toast, setToast] = useState(null);
  const who = session?.name || 'Owner';
  const flash = (msg, danger = false) => { setToast({ msg, danger }); setTimeout(() => setToast(null), 4200); };

  return (
    <>
      <CardHeader icon="boxes" eyebrow="GDSP COMPLIANT" title="Inventory & Warehouse" right={<Chip color={g.cyan} icon="thermometer">Good Distribution & Storage Practice</Chip>} />

      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 16 }}>
        {TABS.map((t) => {
          const on = t.key === tab;
          return <span key={t.key} onClick={() => setTab(t.key)} className="clk" style={{ padding: '7px 13px', borderRadius: 9, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', color: on ? g.ink : g.dim, background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}` }}>{t.label}</span>;
        })}
      </div>

      {tab === 'stock' && <AllStock inv={inv} />}
      {tab === 'dispatch' && <Dispatch inv={inv} who={who} flash={flash} />}
      {tab === 'receive' && <Receiving inv={inv} flash={flash} />}
      {tab === 'expiring' && <Expiring inv={inv} flash={flash} />}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(toast.danger ? g.red : g.green, 0.45)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name={toast.danger ? 'triangle-alert' : 'check'} size={16} style={{ color: toast.danger ? g.red : g.green }} />{toast.msg}
        </div>
      )}
    </>
  );
}
