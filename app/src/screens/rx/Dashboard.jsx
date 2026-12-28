import { useEffect, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton, IconTile } from '../../components/atoms.jsx';
import { Card, CardHeader, CountBadge, StatusBadge, KpiTile } from '../../components/ui.jsx';
import { useInventory, refreshInventory, expiryStatus, stockStatus, batchLines } from '../../lib/inventory.js';
import { listSales, listAudit, listTopSellers, countPatients, listAnswersDue } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';

const rowBorder = { borderBottom: `1px solid ${g.lineSoft}` };
const EXPIRY_COLORS = { EXPIRED: g.red, '< 1 MONTH': g.orange, '< 3 MONTHS': g.amber };
const jd = (n) => `JD ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// last few audit entries, mapped for the QA activity feed
const loadActivity = () => listAudit(4).then((rows) => rows.map((r) => ({
  act: r.action,
  detail: r.detail || '',
  time: r.created_at ? new Date(r.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
})));

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/* ---------------- station shell ---------------- */
// Every dashboard section is a "station": a glass card with its own gradient
// signature strip + header, so the command center reads as distinct work areas.
function Station({ icon, eyebrow, title, grad = g.gPrimary, right, children }) {
  return (
    <Card style={{ marginBottom: 16 }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: grad }} />
      <CardHeader icon={icon} eyebrow={eyebrow} title={title} right={right} />
      {children}
    </Card>
  );
}

// Pressable action tile used by the Quick-actions / WH / Mall stations.
function ActionTile({ icon, grad = g.gViolet, label, sub, onClick, featured }) {
  return (
    <div
      onClick={onClick}
      className="clk hover-rise"
      style={{
        display: 'flex', alignItems: 'center', gap: 11, padding: '12px 14px', borderRadius: 13,
        cursor: 'pointer', background: featured ? tint(g.violet, 0.10) : g.fill,
        border: `1px solid ${featured ? tint(g.violet, 0.45) : g.line}`,
        boxShadow: featured ? `0 0 24px -10px ${g.violet}` : 'none',
      }}
    >
      <IconTile icon={icon} grad={grad} size={38} radius={11} iconSize={17} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: g.head, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        <div style={{ fontSize: 10.5, color: g.faint }}>{sub}</div>
      </div>
    </div>
  );
}
const tileGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 };

/* ---------------- WH: top dispatched ---------------- */
function TopDispatched({ sellers }) {
  const max = Math.max(...sellers.map((s) => s.units), 1);
  return (
    <div style={{ padding: '12px 14px', borderRadius: 13, background: g.fill, border: `1px solid ${g.line}` }}>
      <div style={{ fontSize: 10.5, letterSpacing: 1.4, color: g.faint, fontWeight: 800, marginBottom: 8 }}>TOP DISPATCHED PRODUCTS</div>
      {sellers.length === 0 ? (
        <div style={{ fontSize: 11.5, color: g.faint }}>Appears as dispensing history accrues.</div>
      ) : (
        <div style={{ display: 'grid', gap: 7 }}>
          {sellers.slice(0, 5).map((s, i) => (
            <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span style={{ width: 15, fontSize: 11.5, fontWeight: 800, color: g.faint }}>{i + 1}</span>
              <span style={{ width: 86, fontSize: 12, fontWeight: 700, color: g.head, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</span>
              <div style={{ flex: 1, height: 7, borderRadius: 999, background: g.track, overflow: 'hidden' }}>
                <div style={{ width: `${(s.units / max) * 100}%`, height: '100%', background: g.gCyan }} />
              </div>
              <span style={{ width: 34, textAlign: 'right', fontSize: 12, fontWeight: 700, color: g.cyan }}>{s.units}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- AI QA Audit station panels ---------------- */
// Each QA surface is its own clearly-bounded panel: colored signature strip,
// icon badge, a readable title and a live count — visible at a glance.
function Panel({ icon, accent, title, count, countColor, children }) {
  return (
    <div style={{ borderRadius: 14, border: `1px solid ${g.line}`, background: g.fill, padding: '13px 14px', position: 'relative', overflow: 'hidden', minWidth: 0 }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: accent }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${g.lineSoft}` }}>
        <div style={{ width: 30, height: 30, borderRadius: 9, display: 'grid', placeItems: 'center', background: tint(accent, 0.13), border: `1px solid ${tint(accent, 0.35)}`, color: accent, flexShrink: 0 }}>
          <Icon name={icon} size={15} />
        </div>
        <span style={{ flex: 1, fontSize: 12.5, fontWeight: 800, letterSpacing: 1.1, color: g.head, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
        <CountBadge color={countColor}>{count}</CountBadge>
      </div>
      {children}
    </div>
  );
}

function AlertsPanel({ inv }) {
  const expired = batchLines(inv).filter((b) => expiryStatus(b.expiry) === 'EXPIRED');
  const belowMin = inv.filter((d) => stockStatus(d) !== 'OK');
  const count = expired.length + belowMin.length;
  return (
    <Panel icon="triangle-alert" accent={g.amber} title="STOCK & DISPATCH ALERTS" count={count} countColor={count ? g.amber : g.green}>
      {count === 0 && <div style={{ fontSize: 12.5, color: g.faint, padding: '8px 0' }}>No stock alerts — nothing expired and nothing below minimum.</div>}
      {expired.map((b) => (
        <div key={`e-${b.key}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', ...rowBorder }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{b.drug.brand} {b.drug.strength}</div>
            <div style={{ fontSize: 11, color: g.red, fontWeight: 700 }}>EXPIRED — batch {b.batch} — {b.shelfQty + b.whQty + b.quarantined} units — write off in Inventory</div>
          </div>
          <Chip color={g.red}>{b.expiry}</Chip>
        </div>
      ))}
      {belowMin.map((d) => (
        <div key={`b-${d.id}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', ...rowBorder }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconTile icon="pill" grad={g.gHot} size={32} radius={9} iconSize={16} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{d.brand} {d.strength}</div>
              <div style={{ fontSize: 11, color: g.amber }}>{stockStatus(d) === 'OUT' ? 'out of shelf stock' : 'below minimum'} - storekeeper to dispatch</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: g.amber }}>{d.shelfQty} left</div>
            <div style={{ fontSize: 10.5, color: g.faint }}>min {d.min} · WH {d.whQty}</div>
          </div>
        </div>
      ))}
      <div style={{ marginTop: 10, fontSize: 11, color: g.faint }}>Minimum-stock and expiry alerts are also visible to the Storekeeper.</div>
    </Panel>
  );
}

function ExpiryColumn({ label, rows }) {
  return (
    <div>
      <div style={{ fontSize: 11, letterSpacing: 1.2, color: g.dim, fontWeight: 800, marginBottom: 6 }}>{label}</div>
      {rows.length === 0 && <div style={{ fontSize: 11.5, color: g.faint, padding: '4px 0' }}>Nothing flagged.</div>}
      {rows.map((r) => (
        <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '7px 0', ...rowBorder }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{r.drug}</div>
            <div style={{ fontSize: 10.5, color: g.faint }}>{r.detail}</div>
          </div>
          <StatusBadge color={EXPIRY_COLORS[r.status]}>{r.status}</StatusBadge>
        </div>
      ))}
    </div>
  );
}

function ExpiryPanel({ inv }) {
  const flagged = batchLines(inv).filter((b) => b.shelfQty + b.whQty > 0 && expiryStatus(b.expiry) !== 'OK');
  const shelf = flagged.filter((b) => b.shelfQty > 0).slice(0, 5)
    .map((b) => ({ id: b.key, drug: b.drug.brand, detail: `${b.shelfQty} on shelf - ${b.batch} - ${b.expiry}`, status: expiryStatus(b.expiry) }));
  const warehouse = flagged.filter((b) => b.whQty > 0).slice(0, 5)
    .map((b) => ({ id: b.key, drug: b.drug.brand, detail: `${b.whQty} in WH - ${b.batch} - ${b.expiry}`, status: expiryStatus(b.expiry) }));
  return (
    <Panel icon="clock" accent={g.red} title="EXPIRY WATCH" count={flagged.length} countColor={flagged.length ? g.red : g.green}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        <ExpiryColumn label="PHARMACY SHELF" rows={shelf} />
        <ExpiryColumn label="WAREHOUSE" rows={warehouse} />
      </div>
    </Panel>
  );
}

function ActivityPanel({ activity, activityError }) {
  return (
    <Panel icon="fingerprint" accent={g.cyan} title="LATEST AUDIT ACTIVITY" count={activity.length} countColor={g.cyan}>
      {activityError ? (
        <div style={{ fontSize: 11.5, color: g.faint, padding: '4px 0' }}>Audit access is required to see the activity feed.</div>
      ) : activity.length === 0 ? (
        <div style={{ fontSize: 11.5, color: g.faint, padding: '4px 0' }}>No audit entries yet.</div>
      ) : (
        activity.map((r, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', ...rowBorder }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{r.act}</div>
              <div style={{ fontSize: 11, color: g.faint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 340 }}>{r.detail}</div>
            </div>
            <div style={{ fontSize: 11, color: g.faint, whiteSpace: 'nowrap' }}>{r.time}</div>
          </div>
        ))
      )}
    </Panel>
  );
}

/* ---------------- screen ---------------- */
export default function Dashboard({ session, onNavigate }) {
  const isOwner = session?.role === 'owner';
  const inv = useInventory();
  // the shared catalog store can be stale after a POS dispense — refetch on mount
  useEffect(() => { refreshInventory(); }, []);
  const { data: sales, error: salesError, retry: retrySales } = useLoad(listSales, []);
  const { data: activity, error: activityError, retry: retryActivity } = useLoad(loadActivity, []);
  const { data: topSellers, retry: retryTop } = useLoad(listTopSellers, []);
  const { data: customers, error: customersError, retry: retryCustomers } = useLoad(countPatients, null);

  // emergency sales whose red-warning answer is still missing (owner: all, pharmacist: their own)
  const { data: answersDue, retry: retryDue } = useLoad(listAnswersDue, []);

  const refresh = () => { retryDue(); retrySales(); retryActivity(); retryTop(); retryCustomers(); refreshInventory(); };

  // "details later" stubs surface an honest note instead of doing nothing
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4200); return () => clearTimeout(t); }, [toast]);
  const soon = (what) => setToast(`${what} arrives with the Ph Mall Marketplace build — details in a later wave.`);

  // live figures from completed sales (today / month-to-date, local time)
  const now = new Date();
  const sameDay = (d) => d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  const sameMonth = (d) => d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  const completed = sales.filter((s) => s.status === 'Completed' && s.createdAt);
  const today = completed.filter((s) => sameDay(new Date(s.createdAt)));
  const mtd = completed.filter((s) => sameMonth(new Date(s.createdAt)));
  const revenueToday = today.reduce((n, s) => n + s.total, 0);
  const unitsToday = today.reduce((n, s) => n + (s.units || 0), 0);
  const profitMtd = mtd.reduce((n, s) => n + s.profit, 0);
  const revenueMtd = mtd.reduce((n, s) => n + s.total, 0);
  const val = (v) => (salesError ? '—' : v);

  const kpis = [
    { key: 'revenue', icon: 'dollar-sign', grad: g.gPrimary, accent: g.violet, delta: 'today', deltaColor: g.cyan, label: 'Revenue (today)', value: val(jd(revenueToday)) },
    { key: 'scripts', icon: 'receipt', grad: g.gCyan, accent: g.cyan, delta: 'today', deltaColor: g.cyan, label: 'Dispenses + units (today)', value: val(`${today.length} + ${unitsToday}`) },
    ...(isOwner ? [{ key: 'profit', icon: 'trending-up', grad: g.gTeal, accent: g.teal, delta: 'MTD', deltaColor: g.teal, label: 'Gross profit (MTD)', value: val(jd(profitMtd)), sub: revenueMtd ? `/ ${((profitMtd / revenueMtd) * 100).toFixed(0)}%` : undefined }] : []),
    { key: 'customers', icon: 'users', grad: g.gHot, accent: g.magenta, delta: 'live', deltaColor: g.magenta, label: 'Total customers', value: customersError ? '—' : String(customers ?? '—') },
  ];

  return (
    <>
      {/* welcome — whoever signs in sees their own name */}
      <div style={{ margin: '2px 0 14px' }}>
        <div style={{ fontSize: 21, fontWeight: 800, color: g.head }}>
          Welcome, <span className="tg">{session?.name || session?.label}</span>
        </div>
        <div style={{ fontSize: 12.5, color: g.dim, marginTop: 3 }}>{greeting()} — here's your pharmacy at a glance.</div>
      </div>

      {answersDue.length > 0 && (
        <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14, padding: '11px 14px', borderRadius: 13, background: tint(g.red, 0.08), border: `1px solid ${tint(g.red, 0.4)}` }}>
          <Icon name="zap" size={17} style={{ color: g.red }} />
          <span style={{ flex: 1, fontSize: 13, color: g.text }}><b>{answersDue.length === 1 ? '1 emergency answer is missing.' : `${answersDue.length} emergency answers are missing.`}</b> {[...new Set(answersDue.map((a) => a.staff))].join(', ')}</span>
          <GhostButton icon="arrow-right" onClick={() => onNavigate('pos')}>{answersDue.length === 1 ? 'Open it' : 'Open them'}</GhostButton>
        </div>
      )}

      <CardHeader
        icon="activity"
        eyebrow="LIVE OVERVIEW"
        title="Pharmacy Command Center"
        right={<GhostButton icon="refresh-cw" onClick={refresh}>Refresh</GhostButton>}
      />

      {/* station 1 — sales overview */}
      <Station icon="trending-up" eyebrow="STATION 01" title="Sales overview" grad={g.gPrimary}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {kpis.map((k) => (
            <KpiTile key={k.key} icon={k.icon} grad={k.grad} accent={k.accent} delta={k.delta} deltaColor={k.deltaColor} label={k.label} value={k.value} sub={k.sub} spark={false} />
          ))}
        </div>
      </Station>

      {/* station 2 — quick actions */}
      <Station icon="zap" eyebrow="STATION 02" title="Quick actions" grad={g.gCyan}>
        <div style={tileGrid}>
          <ActionTile featured icon="scan-line" grad={g.gPrimary} label="New sale" sub="Open the Point of Sale" onClick={() => onNavigate('pos')} />
          <ActionTile icon="file-text" grad={g.gViolet} label="Create Purchase Request" sub="Details in a later wave" onClick={() => soon('Purchase Requests')} />
          <ActionTile icon="arrow-right-left" grad={g.gViolet} label="Convert PRs → Purchase Orders" sub="Details in a later wave" onClick={() => soon('PR → PO conversion')} />
          <ActionTile icon="store" grad={g.gHot} label="Ph Mall products list" sub="Details in a later wave" onClick={() => soon('The Ph Mall products list')} />
          <ActionTile icon="search" grad={g.gHot} label="Search Ph Mall Market" sub="Details in a later wave" onClick={() => soon('Ph Mall Market search')} />
          <ActionTile icon="microscope" grad={g.gHot} label="Mall search" sub="Details in a later wave" onClick={() => soon('Mall search')} />
        </div>
      </Station>

      {/* station 3 — warehouse overview */}
      <Station icon="boxes" eyebrow="STATION 03" title="WH Overview" grad={g.gTeal}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 12 }} className="two-col">
          <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
            <ActionTile icon="zap" grad={g.gTeal} label="Quick smart dispatch" sub="Open warehouse dispatch" onClick={() => onNavigate('inventory')} />
            <ActionTile icon="store" grad={g.gHot} label="Sell Ph Mall" sub="Details in a later wave" onClick={() => soon('Selling on Ph Mall')} />
          </div>
          <TopDispatched sellers={topSellers} />
        </div>
      </Station>

      {/* station 4 — AI QA audit (stock alerts + expiry watch + audit activity, one surface) */}
      <Station
        icon="fingerprint" eyebrow="STATION 04" title="AI QA Audit" grad={g.gHot}
        right={(
          <div style={{ display: 'flex', gap: 8 }}>
            <GhostButton icon="boxes" onClick={() => onNavigate('inventory')}>Open warehouse</GhostButton>
            <GhostButton icon="fingerprint" onClick={() => onNavigate('audit')}>View audit</GhostButton>
          </div>
        )}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          <AlertsPanel inv={inv} />
          <ExpiryPanel inv={inv} />
          <ActivityPanel activity={activity} activityError={activityError} />
        </div>
      </Station>

      {/* station 5 — mall market overview */}
      <Station icon="store" eyebrow="STATION 05" title="Mall Market Overview" grad={g.gViolet}>
        <div style={tileGrid}>
          <ActionTile icon="tag" grad={g.gViolet} label="Special offers" sub="Coming soon — Ph Mall" onClick={() => soon('Special offers')} />
          <ActionTile icon="star" grad={g.gPrimary} label="Exclusive offers" sub="Coming soon — Ph Mall" onClick={() => soon('Exclusive offers')} />
          <ActionTile icon="flame" grad={g.gHot} label="Flash sale" sub="Coming soon — Ph Mall" onClick={() => soon('Flash sales')} />
        </div>
      </Station>

      {/* station 6 — trending brands (live, from dispensed units) */}
      <Station icon="trending-up" eyebrow="STATION 06" title="Trending Brands" grad={g.gPrimary}
        right={<Chip color={g.cyan}>{topSellers.length ? 'live · by units dispensed' : 'awaiting data'}</Chip>}>
        {topSellers.length === 0 ? (
          <div style={{ fontSize: 12.5, color: g.faint }}>Trends appear as dispensing history accrues.</div>
        ) : (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {topSellers.map((s, i) => (
              <span key={s.name} className="chip" style={{ padding: '7px 14px', fontSize: 12.5, fontWeight: 700, color: i === 0 ? g.ink : g.text, background: i === 0 ? g.gPrimary : g.fill, border: `1px solid ${i === 0 ? 'transparent' : g.line}` }}>
                <span style={{ fontWeight: 800, opacity: 0.7 }}>#{i + 1}</span>&nbsp;{s.name}
                <span style={{ opacity: 0.75 }}>· {s.units}</span>
              </span>
            ))}
          </div>
        )}
      </Station>

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(g.violet, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name="sparkles" size={16} style={{ color: g.violet }} />{toast}
        </div>
      )}
    </>
  );
}
