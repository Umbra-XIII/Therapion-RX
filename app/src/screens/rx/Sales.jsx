import { g, tint } from '../../theme.js';
import { Chip, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader, KpiTile, RetryNotice } from '../../components/ui.jsx';
import { PROCUREMENT } from '../../data/sales.js';
import { listSales, listSalesDaily, listTopSellers } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';

const jd = (n) => `JD ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// simple vertical bar chart (no chart lib)
function Bars({ data, height = 150, color = g.violet }) {
  const max = Math.max(...data, 1); // guard the all-zero case
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height, paddingTop: 6 }}>
      {data.map((v, i) => {
        const last = i === data.length - 1;
        return (
          <div key={i} title={`${v}`} style={{ flex: 1, height: `${(v / max) * 100}%`, minHeight: 2, borderRadius: '5px 5px 2px 2px', background: last ? g.gPrimary : tint(color, 0.5), boxShadow: last ? `0 0 14px ${tint(g.magenta, 0.5)}` : 'none' }} />
        );
      })}
    </div>
  );
}

const SAMPLE = { fontSize: 11, color: g.faint, marginTop: 10, lineHeight: 1.5 };

// build a 14-day revenue array (oldest→today) from v_sales_daily rows
function build14d(daily) {
  const byDay = Object.fromEntries(daily.map((d) => [d.day, d.revenue]));
  const out = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push(Math.round((byDay[key] || 0) * 100) / 100);
  }
  return out;
}

function RevenueCard({ series, hasData }) {
  return (
    <Card>
      <CardHeader icon="trending-up" eyebrow="14-DAY" title="Revenue & scripts" />
      {hasData ? (
        <>
          <Bars data={series} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10.5, color: g.faint }}>
            <span>14d ago</span><span>7d</span><span style={{ color: g.magenta, fontWeight: 700 }}>Today</span>
          </div>
        </>
      ) : (
        <div style={{ fontSize: 12.5, color: g.faint, padding: '24px 2px' }}>No sales in the last 14 days yet — the trend fills in as dispenses are completed.</div>
      )}
    </Card>
  );
}

function TopSellersCard({ sellers }) {
  const max = Math.max(...sellers.map((s) => s.units), 1);
  return (
    <Card>
      <CardHeader icon="award" eyebrow="UNITS" title="Top sellers" />
      {sellers.length === 0 ? (
        <div style={{ fontSize: 12.5, color: g.faint, padding: '10px 2px' }}>No units sold yet.</div>
      ) : (
        <div style={{ display: 'grid', gap: 9 }}>
          {sellers.map((s, i) => (
            <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 18, fontSize: 12, fontWeight: 800, color: g.faint }}>{i + 1}</span>
              <span style={{ width: 92, fontSize: 12.5, fontWeight: 700, color: g.head }}>{s.name}</span>
              <div style={{ flex: 1, height: 8, borderRadius: 999, background: g.fill, overflow: 'hidden' }}>
                <div style={{ width: `${(s.units / max) * 100}%`, height: '100%', background: g.gCyan }} />
              </div>
              <span style={{ width: 40, textAlign: 'right', fontSize: 12.5, fontWeight: 700, color: g.cyan }}>{s.units}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function ProcurementCard() {
  const max = Math.max(...PROCUREMENT.map((p) => p.spend));
  return (
    <Card>
      <CardHeader icon="boxes" eyebrow="MTD - PURCHASE ORDERS" title="Procurement spend by supplier" />
      <div style={{ display: 'grid', gap: 11 }}>
        {PROCUREMENT.map((p) => (
          <div key={p.supplier}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: g.text }}>{p.supplier}</span>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: g.head }}>{jd(p.spend)}</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: g.fill, overflow: 'hidden' }}>
              <div style={{ width: `${(p.spend / max) * 100}%`, height: '100%', background: g.gViolet }} />
            </div>
          </div>
        ))}
      </div>
      <div style={SAMPLE}>Sample — wires to purchase-order records in a later step.</div>
    </Card>
  );
}

const th = { textAlign: 'left', padding: '8px 10px', fontSize: 10.5, letterSpacing: 0.5, color: g.faint, fontWeight: 800, borderBottom: `1px solid ${g.line}`, whiteSpace: 'nowrap' };
const td = { padding: '9px 10px', fontSize: 12.5, color: g.text, borderBottom: `1px solid ${g.lineSoft}`, whiteSpace: 'nowrap' };

function TransactionsCard({ sales, loading, error, onRetry }) {
  const fmt = (ts) => (ts ? new Date(ts).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  return (
    <Card>
      <CardHeader icon="receipt" eyebrow="LIVE" title="Recent transactions" right={<Chip color={g.cyan}>{sales.length}</Chip>} />
      {error ? (
        <RetryNotice message={error} onRetry={onRetry} />
      ) : loading ? (
        <div style={{ fontSize: 12.5, color: g.faint, padding: '8px 2px' }}>Loading transactions…</div>
      ) : sales.length === 0 ? (
        <div style={{ fontSize: 12.5, color: g.faint, padding: '8px 2px' }}>No sales recorded yet — complete a dispense in Point of Sale and it lands here.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
            <thead>
              <tr><th style={th}>TX</th><th style={th}>Time</th><th style={th}>Patient</th><th style={th}>Items</th><th style={th}>Total</th><th style={th}>Payment</th><th style={th}>Profit</th></tr>
            </thead>
            <tbody>
              {sales.map((t) => (
                <tr key={t.tx}>
                  <td style={{ ...td, color: g.head, fontWeight: 700 }}>{t.tx}</td>
                  <td style={{ ...td, color: g.faint }}>{fmt(t.createdAt)}</td>
                  <td style={td}>{t.patient}</td>
                  <td style={td}>{t.items}</td>
                  <td style={{ ...td, color: g.cyan, fontWeight: 700 }}>{jd(t.total)}</td>
                  <td style={{ ...td, color: g.dim }}>{t.pay}</td>
                  <td style={{ ...td, color: g.teal, fontWeight: 700 }}>{jd(t.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function Sales() {
  const { data: sales, loading, error, retry: retrySales } = useLoad(listSales, []);
  const { data: daily, retry: retryDaily } = useLoad(listSalesDaily, []);
  const { data: topSellers, retry: retryTop } = useLoad(listTopSellers, []);
  const load = () => { retrySales(); retryDaily(); retryTop(); };

  // GDPR-light CSV of the recent-transactions table (no more than what's on screen)
  const exportCsv = () => {
    if (!sales.length) return;
    const head = ['TX', 'Time', 'Patient', 'Items', 'Subtotal', 'Total', 'Payment', 'Profit'];
    const lines = sales.map((t) => [
      t.tx, t.createdAt ? new Date(t.createdAt).toISOString() : '', t.patient,
      t.items, t.subtotal.toFixed(2), t.total.toFixed(2), t.pay, t.profit.toFixed(2),
    ]);
    const csv = [head, ...lines]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = `therapion-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  const series14d = build14d(daily);
  const hasTrend = series14d.some((v) => v > 0);

  // KPIs computed from live month-to-date completed sales
  const now = new Date();
  const mtd = sales.filter((s) => {
    if (s.status !== 'Completed' || !s.createdAt) return false;
    const d = new Date(s.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const revenue = mtd.reduce((n, s) => n + s.total, 0);
  const profit = mtd.reduce((n, s) => n + s.profit, 0);
  const discounts = mtd.reduce((n, s) => n + Math.max(0, s.subtotal - s.total), 0);
  const txCount = mtd.length;
  const avgBasket = txCount ? revenue / txCount : 0;
  const marginPct = revenue ? (profit / revenue) * 100 : 0;

  const kpis = [
    { key: 'rev', icon: 'dollar-sign', grad: g.gPrimary, accent: g.violet, label: 'MTD revenue', value: jd(revenue) },
    { key: 'tx', icon: 'receipt', grad: g.gCyan, accent: g.cyan, label: 'Transactions (MTD)', value: String(txCount) },
    { key: 'basket', icon: 'shopping-cart', grad: g.gViolet, accent: g.purple, label: 'Avg. basket', value: jd(avgBasket) },
    { key: 'margin', icon: 'trending-up', grad: g.gTeal, accent: g.teal, label: 'Gross margin', value: `${marginPct.toFixed(1)}%` },
    { key: 'disc', icon: 'wallet', grad: g.gHot, accent: g.magenta, label: 'Discounts (MTD)', value: jd(discounts) },
  ];

  return (
    <>
      <CardHeader
        icon="trending-up" eyebrow="SALES AI" title="Sales & Analytics"
        right={(
          <div style={{ display: 'flex', gap: 8 }}>
            <GhostButton icon="refresh-cw" onClick={load}>Refresh</GhostButton>
            <GhostButton icon="file-text" onClick={exportCsv} style={{ opacity: sales.length ? 1 : 0.5 }}>Export CSV</GhostButton>
          </div>
        )}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 16 }}>
        {kpis.map((k) => (
          <KpiTile key={k.key} icon={k.icon} grad={k.grad} accent={k.accent} delta="live" deltaColor={g.teal} label={k.label} value={k.value} />
        ))}
      </div>
      <div className="two-col" style={{ marginBottom: 16 }}>
        <RevenueCard series={series14d} hasData={hasTrend} />
        <TopSellersCard sellers={topSellers} />
      </div>
      <div style={{ marginBottom: 16 }}><ProcurementCard /></div>
      <TransactionsCard sales={sales} loading={loading} error={error} onRetry={load} />
    </>
  );
}
