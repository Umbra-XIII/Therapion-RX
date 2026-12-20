import { useMemo, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton, PrimaryButton } from '../../components/atoms.jsx';
import { Card, CardHeader, KpiTile, RetryNotice } from '../../components/ui.jsx';
import { netOf } from '../../data/payroll.js';
import { recordAudit } from '../../lib/audit.js';
import { listStaff, payStaff, runPayroll as runPayrollDb } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';

const jd = (n) => `JD ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 10, letterSpacing: 0.4, color: g.faint, fontWeight: 800, borderBottom: `1px solid ${g.line}`, whiteSpace: 'nowrap' };
const td = { padding: '9px 10px', fontSize: 12.5, color: g.text, borderBottom: `1px solid ${g.lineSoft}`, whiteSpace: 'nowrap' };

const listActiveStaff = () => listStaff().then((s) => s.filter((x) => x.active !== false));

export default function Payroll() {
  const { data: rows, setData: setRows, loading, error, retry: load } = useLoad(listActiveStaff, []);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3800); };
  const period = new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' });

  const totals = useMemo(() => {
    const net = rows.reduce((s, e) => s + netOf(e), 0);
    const paid = rows.filter((e) => e.status === 'Paid').length;
    return { net, paid, pending: rows.length - paid };
  }, [rows]);

  const pay = async (emp) => {
    try { await payStaff(emp.id); }
    catch (e) { console.error('payStaff failed', e); flash(`Could not pay ${emp.name}: ${e.message || 'request failed'}.`); return; }
    setRows((rs) => rs.map((x) => (x.id === emp.id ? { ...x, status: 'Paid' } : x)));
    recordAudit({ act: 'Payroll payment', risk: 'ok', detail: `${emp.name} · ${jd(netOf(emp))} net · marked Paid` });
    flash(`Paid ${emp.name} · ${jd(netOf(emp))}.`);
  };

  const doRun = async () => {
    const pending = rows.filter((e) => e.status === 'Pending');
    if (pending.length === 0) { flash('All staff already paid this month.'); return; }
    const paidStaff = pending.map((e) => ({ id: e.id, name: e.name, base: e.base, allowance: e.allowance, deductions: e.deductions, net: netOf(e) }));
    const sum = paidStaff.reduce((s, e) => s + e.net, 0);
    setBusy(true);
    try { await runPayrollDb(period, paidStaff); }
    catch (e) { console.error('runPayroll failed', e); flash(`Payroll run failed: ${e.message || 'request failed'}.`); setBusy(false); return; }
    setRows((rs) => rs.map((e) => ({ ...e, status: 'Paid' })));
    recordAudit({ act: 'Payroll run', risk: 'ok', detail: `${period} · ${pending.length} staff paid · ${jd(sum)} disbursed` });
    flash(`Payroll run · ${pending.length} staff paid · ${jd(sum)} disbursed.`);
    setBusy(false);
  };

  return (
    <>
      <CardHeader
        icon="wallet" eyebrow="OPERATIONS" title="Payroll"
        right={<PrimaryButton icon="send" onClick={doRun} disabled={busy || loading} style={{ padding: '8px 14px', fontSize: 12.5 }}>{busy ? 'Running…' : 'Run payroll'}</PrimaryButton>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
        <KpiTile icon="users" grad={g.gPrimary} delta="staff" deltaColor={g.cyan} label="Employees" value={String(rows.length)} spark={false} />
        <KpiTile icon="wallet" grad={g.gViolet} delta={period} deltaColor={g.violet} label="Monthly net payroll" value={jd(totals.net)} spark={false} />
        <KpiTile icon="check" grad={g.gTeal} delta="done" deltaColor={g.green} label="Paid" value={String(totals.paid)} spark={false} />
        <KpiTile icon="clock" grad={g.gHot} delta={totals.pending ? 'due' : 'clear'} deltaColor={totals.pending ? g.amber : g.green} label="Pending" value={String(totals.pending)} spark={false} />
      </div>

      <Card>
        <CardHeader icon="wallet" eyebrow="THIS MONTH" title="Payroll register" />
        {error ? (
          <RetryNotice message={error} onRetry={load} />
        ) : loading ? (
          <div style={{ fontSize: 12.5, color: g.faint, padding: '8px 2px' }}>Loading register…</div>
        ) : rows.length === 0 ? (
          <div style={{ fontSize: 12.5, color: g.faint, padding: '8px 2px' }}>No staff on the register yet — the owner adds staff and their pay in identity/HR.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
              <thead><tr><th style={th}>Employee</th><th style={th}>Role</th><th style={th}>Base</th><th style={th}>Allowance</th><th style={th}>Deductions</th><th style={th}>Attendance</th><th style={th}>Net</th><th style={th}>Status</th><th style={th}></th></tr></thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td style={{ ...td, color: g.head, fontWeight: 700 }}>{e.name}</td>
                    <td style={{ ...td, color: g.dim }}>{e.role}</td>
                    <td style={td}>{jd(e.base)}</td>
                    <td style={{ ...td, color: g.teal }}>+{jd(e.allowance)}</td>
                    <td style={{ ...td, color: g.red }}>−{jd(e.deductions)}</td>
                    <td style={{ ...td, color: e.attendance >= 97 ? g.green : g.amber }}>{e.attendance}%</td>
                    <td style={{ ...td, color: g.cyan, fontWeight: 800 }}>{jd(netOf(e))}</td>
                    <td style={td}><Chip color={e.status === 'Paid' ? g.green : g.amber}>{e.status}</Chip></td>
                    <td style={td}>{e.status === 'Pending' && <GhostButton icon="check" onClick={() => pay(e)}>Pay</GhostButton>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
