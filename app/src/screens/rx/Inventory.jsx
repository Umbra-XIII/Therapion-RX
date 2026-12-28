import { Fragment, useEffect, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton, PrimaryButton, IconTile } from '../../components/atoms.jsx';
import { Card, CardHeader, StatusBadge } from '../../components/ui.jsx';
import { INSPECTION_CHECKS } from '../../data/inventory.js';
import { categoryOf } from '../../data/drugs.js';
import { useInventory, refreshInventory, dispatchStock, receiveStock, disposeStock, expiryStatus, stockStatus, storageOf, monthsToExpiry, batchLines } from '../../lib/inventory.js';
import { isExpired, parseExpiry, takeFirst } from '../../lib/batches.js';
import { hits, matchText, hiddenMatches, supplierOf, byName } from '../../lib/find.js';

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

/* ---------- search and filters, shared by the tabs ---------- */
const NO_FIND = { q: '', category: '', type: '', supplier: '' };
const matchLists = (d, find) => (!find.category || categoryOf(d) === find.category) && (!find.type || d.type === find.type) && (!find.supplier || d.supplier === find.supplier);
const matchDrug = (d, find) => matchLists(d, find) && matchText(d, d.batches, find.q);
// for a list with one line per batch: a batch number finds that batch only
const matchBatch = (b, find) => matchLists(b.drug, find) && matchText(b.drug, [b], find.q);

// a text with the searched letters highlighted
function Mark({ text, q, isExpiry }) {
  const out = [];
  let at = 0;
  for (const [from, to] of hits(text, q, isExpiry)) {
    out.push(text.slice(at, from), <mark key={from} style={{ background: g.amber, color: g.ink, borderRadius: 3, padding: '0 1px' }}>{text.slice(from, to)}</mark>);
    at = to;
  }
  return <>{out}{String(text ?? '').slice(at)}</>;
}
// what matched when it is not on the line itself, e.g. "Ingredient: Salbutamol"
function Also({ d, batches = d.batches, q, shown }) {
  return hiddenMatches(d, batches, q, shown).map((x) => (
    <div key={x.label + x.text} style={{ color: g.dim, fontWeight: 400, fontSize: 11 }}>{x.label}: <Mark text={x.text} q={q} isExpiry={x.isExpiry} /></div>
  ));
}

// `states` are the tab's own quick filters: [{ key, label, count, color }].
function FindBar({ inv, find, setFind, states = [], state, setState, shown, total, unit = 'drugs' }) {
  const set = (key) => (e) => setFind({ ...find, [key]: e.target.value });
  const options = (of) => [...new Set(inv.map(of).filter(Boolean))].sort();
  const active = Object.values(find).some(Boolean) || !!state;
  const pick = (key, label, list) => (
    <select value={find[key]} onChange={set(key)} aria-label={label} style={{ ...field, flex: '1 1 140px', borderColor: find[key] ? g.violet : g.line }}>
      <option value="">{label}</option>
      {list.map((v) => <option key={v} value={v}>{v}</option>)}
    </select>
  );
  return (
    <div style={{ marginBottom: 14, display: 'grid', gap: 9 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '3 1 260px' }}>
          <span style={{ position: 'absolute', left: 12, top: 10, color: g.faint }}><Icon name="search" size={15} /></span>
          <input value={find.q} onChange={set('q')} aria-label="Search" placeholder="Search drug, batch, expiry, supplier, barcode…" style={{ ...field, width: '100%', paddingLeft: 36 }} />
        </div>
        {pick('category', 'All categories', options(categoryOf))}
        {pick('type', 'Rx and OTC', options((d) => d.type))}
        {pick('supplier', 'All suppliers', options((d) => d.supplier))}
      </div>
      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
        {states.map((f) => {
          const on = state === f.key;
          return (
            <button key={f.key} type="button" aria-pressed={on} onClick={() => setState(on ? '' : f.key)} className="clk" style={{ padding: '5px 11px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: on ? g.ink : g.text, background: on ? f.color : g.fill, border: `1px solid ${on ? f.color : g.line}` }}>
              {f.label} <span style={{ color: on ? g.ink : g.dim }}>{f.count}</span>
            </button>
          );
        })}
        <span role="status" style={{ marginLeft: 'auto', fontSize: 12, color: active ? g.head : g.faint }}>{active ? `Showing ${shown} of ${total} ${unit}` : `${total} ${unit}`}</span>
        {active && <GhostButton icon="x" onClick={() => { setFind(NO_FIND); setState?.(''); }} style={{ padding: '5px 10px', fontSize: 12 }}>Clear</GhostButton>}
      </div>
    </div>
  );
}
const Nothing = () => <div style={{ color: g.dim, fontSize: 13, padding: '14px 4px' }}>Nothing matches this search. Change it or tap Clear.</div>;

function GdspNote({ children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 12px', borderRadius: 11, background: tint(g.cyan, 0.08), border: `1px solid ${tint(g.cyan, 0.25)}`, marginBottom: 14, fontSize: 12, color: g.dim, lineHeight: 1.5 }}>
      <Icon name="shield-check" size={15} style={{ color: g.cyan, flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  );
}

/* ---------- All stock: a drug, and one line under it for each batch ---------- */
const STOCK_STATES = [
  { key: 'low', label: 'Low or out', color: g.amber, test: (d) => stockStatus(d) !== 'OK' },
  { key: 'soon', label: 'Expiring soon', color: g.orange, test: (d) => d.batches.some((b) => ['< 1 MONTH', '< 3 MONTHS'].includes(expiryStatus(b.expiry))) },
  { key: 'expired', label: 'Expired', color: g.red, test: (d) => d.batches.some((b) => isExpired(b.expiry)) },
  { key: 'quarantine', label: 'Quarantine', color: g.violet, test: (d) => d.quarantined > 0 },
];
function AllStock({ inv, find, setFind }) {
  const [state, setState] = useState('');
  const found = inv.filter((d) => matchDrug(d, find));
  const states = STOCK_STATES.map((f) => ({ ...f, count: found.filter(f.test).length }));
  const first = (d) => d.batches[0]?.expiry || '9999';
  const rows = (state ? found.filter(STOCK_STATES.find((f) => f.key === state).test) : found).sort((a, b) => byName(find.q)(a, b) || first(a).localeCompare(first(b)));
  return (
    <Card>
      <CardHeader icon="boxes" eyebrow="GDSP · FEFO" title="All stock" right={<Chip color={g.violet}>{inv.length} SKUs · {batchLines(inv).length} batches</Chip>} />
      <GdspNote>Every batch has its own line under its drug, earliest expiry first (<b>FEFO</b>). The drug&apos;s own numbers count in-date stock only: expired batches can&apos;t be sold or dispatched.</GdspNote>
      <FindBar inv={inv} find={find} setFind={setFind} states={states} state={state} setState={setState} shown={rows.length} total={inv.length} />
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
          <thead><tr><th style={th}>Drug</th><th style={th}>Batch</th><th style={th}>Expiry</th><th style={th}>Received</th><th style={th}>Supplier</th><th style={th}>Shelf</th><th style={th}>WH</th><th style={th}>Quarantine</th><th style={th}>Min</th><th style={th}>Status</th></tr></thead>
          <tbody>
            {rows.map((d) => {
              const ss = stockStatus(d);
              return (
                <Fragment key={d.id}>
                  <tr style={{ background: g.fill }}>
                    <td style={{ ...td, color: g.head, fontWeight: 700 }}>
                      <Mark text={d.brand} q={find.q} /> <span style={{ color: g.faint, fontWeight: 400 }}><Mark text={d.strength} q={find.q} /></span>
                      <div style={{ color: g.faint, fontWeight: 400, fontSize: 11 }}><Mark text={storageOf(d)} q={find.q} /></div>
                      <Also d={d} q={find.q} shown={[...(d.batches.length ? ['supplier'] : []), ...d.batches.map((b) => b.batch)]} />
                    </td>
                    <td colSpan={4} style={{ ...td, color: g.faint, fontSize: 11.5 }}>{d.batches.length === 1 ? '1 batch' : `${d.batches.length} batches`}</td>
                    <td style={{ ...td, fontWeight: 800, color: g.head }}>{d.shelfQty}</td>
                    <td style={{ ...td, fontWeight: 800, color: g.cyan }}>{d.whQty}</td>
                    <td style={{ ...td, color: d.quarantined ? g.amber : g.faint }}>{d.quarantined || '—'}</td>
                    <td style={{ ...td, color: g.faint }}>{d.min}</td>
                    <td style={td}><StatusBadge color={STATUS_COLOR[ss]}>{ss}</StatusBadge></td>
                  </tr>
                  {d.batches.map((b) => {
                    const es = expiryStatus(b.expiry);
                    const dead = es === 'EXPIRED';
                    const next = !dead && b.batch === d.batch && b.shelfQty > 0;
                    return (
                      <tr key={b.batch}>
                        <td style={td} />
                        <td style={{ ...td, color: g.head, fontWeight: 700 }}><Mark text={b.batch} q={find.q} />{next && <span style={{ color: g.green, fontSize: 11, fontWeight: 700 }}> · sold next</span>}</td>
                        <td style={td}><StatusBadge color={EXP_COLOR[es]}><Mark text={b.expiry} q={find.q} isExpiry />{es !== 'OK' ? ` · ${es}` : ''}</StatusBadge></td>
                        <td style={{ ...td, color: g.faint, fontSize: 11.5 }}>{b.receivedAt ? new Date(b.receivedAt).toLocaleDateString('en-GB') : 'opening stock'}</td>
                        <td style={{ ...td, color: g.faint, fontSize: 11.5 }}>{supplierOf(d, b) ? <Mark text={supplierOf(d, b)} q={find.q} /> : '—'}</td>
                        <td style={{ ...td, color: dead ? g.red : g.text }}>{b.shelfQty}</td>
                        <td style={{ ...td, color: dead ? g.red : g.text }}>{b.whQty}</td>
                        <td style={{ ...td, color: b.quarantined ? g.amber : g.faint }}>{b.quarantined || '—'}</td>
                        <td style={td} />
                        <td style={{ ...td, color: g.red, fontSize: 11.5, fontWeight: 700 }}>{dead ? 'Not for sale' : ''}</td>
                      </tr>
                    );
                  })}
                  {d.batches.length === 0 && <tr><td style={td} /><td colSpan={9} style={{ ...td, color: g.faint }}>No stock. Receive a batch to add a line.</td></tr>}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && inv.length > 0 && <Nothing />}
    </Card>
  );
}

/* ---------- Dispatch (WH → shelf) ---------- */
const DISPATCH_STATES = [
  { key: 'need', label: 'Shelf low, stock in warehouse', color: g.amber, test: (d) => stockStatus(d) !== 'OK' && d.whQty > 0 },
  { key: 'empty', label: 'Nothing to dispatch', color: g.red, test: (d) => d.whQty === 0 },
];
function Dispatch({ inv, who, flash, find, setFind }) {
  const [state, setState] = useState('');
  const found = inv.filter((d) => matchDrug(d, find));
  const states = DISPATCH_STATES.map((f) => ({ ...f, count: found.filter(f.test).length }));
  const rows = (state ? found.filter(DISPATCH_STATES.find((f) => f.key === state).test) : found).sort(byName(find.q));
  const [qty, setQty] = useState({});
  const setQ = (id, v) => setQty((p) => ({ ...p, [id]: v }));
  const doDispatch = async (d) => {
    const n = Number(qty[d.id] || 1);
    const r = await dispatchStock({ id: d.id, qty: n, qaBy: who });
    if (!r.ok) { flash(r.msg, true); return; }
    setQ(d.id, '');
    const from = (r.batches || []).map((b) => `${b.qty} from batch ${b.batch}`).join(', ');
    flash(`Dispatched ${r.moved} × ${d.brand} (WH → shelf)${from ? `: ${from}` : ''}. QA: ${who}.`);
  };
  return (
    <Card>
      <CardHeader icon="arrow-right-left" eyebrow="WAREHOUSE → PHARMACY" title="Dispatch stock" />
      <GdspNote>Moves units from warehouse to the pharmacy shelf and decrements WH live. <b>FEFO</b>: the batch that expires first goes first, and the list shows which one to take. Expired batches can&apos;t be dispatched. Every move is QA-signed and written to the audit log.</GdspNote>
      <FindBar inv={inv} find={find} setFind={setFind} states={states} state={state} setState={setState} shown={rows.length} total={inv.length} />
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
          <thead><tr><th style={th}>Drug</th><th style={th}>Take from</th><th style={th}>Warehouse</th><th style={th}></th><th style={th}>Shelf</th><th style={th}>Min</th><th style={th}>Dispatch qty</th><th style={th}></th></tr></thead>
          <tbody>
            {rows.map((d) => {
              const n = Number(qty[d.id] || 1);
              const take = takeFirst(d, n, 'whQty');
              const expired = d.whQty === 0 && d.batches.some((b) => b.whQty > 0);
              return (
                <tr key={d.id}>
                  <td style={{ ...td, color: g.head, fontWeight: 700 }}>
                    <Mark text={d.brand} q={find.q} /> <span style={{ color: g.faint, fontWeight: 400 }}><Mark text={d.strength} q={find.q} /></span>
                    <Also d={d} q={find.q} shown={take.map((b) => b.batch)} />
                  </td>
                  <td style={{ ...td, color: g.dim, fontSize: 11.5 }}>
                    {take.length === 0 ? '—' : take.map((b) => <div key={b.batch}>{b.qty} × batch <b style={{ color: g.head }}><Mark text={b.batch} q={find.q} /></b> · exp <Mark text={b.expiry} q={find.q} isExpiry /></div>)}
                  </td>
                  <td style={{ ...td, fontWeight: 800, color: g.cyan, fontSize: 14 }}>{d.whQty}</td>
                  <td style={{ ...td, color: g.faint }}><Icon name="arrow-right" size={14} /></td>
                  <td style={{ ...td, fontWeight: 800, color: g.head, fontSize: 14 }}>{d.shelfQty}{d.shelfQty < d.min && <span style={{ color: g.amber, fontSize: 10, fontWeight: 700 }}> low</span>}</td>
                  <td style={{ ...td, color: g.faint }}>{d.min}</td>
                  <td style={td}>
                    {expired ? <StatusBadge color={g.red}>EXPIRED</StatusBadge> : (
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
      {rows.length === 0 && inv.length > 0 && <Nothing />}
    </Card>
  );
}

/* ---------- Receiving (GDSP inspection) ---------- */
function Receiving({ inv, flash, find, setFind }) {
  const [id, setId] = useState('');
  const [qty, setQty] = useState('');
  const [batch, setBatch] = useState('');
  const [expText, setExpText] = useState('');
  const [checks, setChecks] = useState({});
  const found = inv.filter((d) => matchDrug(d, find)).sort(byName(find.q));
  // a chosen drug stays in the list while searching, so the choice never changes by itself
  const choices = [...found, ...inv.filter((d) => d.id === id && !found.includes(d))];
  const item = inv.find((d) => d.id === id);
  const expiry = parseExpiry(expText);
  const lot = batch.trim().toUpperCase();
  const known = item?.batches.find((b) => b.batch === lot);
  const passed = (c) => (c.auto ? !!expiry && monthsToExpiry(expiry) > 12 : !!checks[c.key]);
  const allPass = INSPECTION_CHECKS.every(passed);
  const ready = !!item && Number(qty) > 0 && !!lot && !!expiry;

  const submit = async () => {
    if (!item) { flash('Choose the drug first.', true); return; }
    if (!(Number(qty) > 0)) { flash('Enter the quantity first.', true); return; }
    if (!lot) { flash('Enter the batch number printed on the pack.', true); return; }
    if (!expiry) { flash('Enter the expiry as month and year, e.g. 05/2028.', true); return; }
    let r;
    try {
      r = await receiveStock({ id, qty: Number(qty), batch: lot, expiry, passed: allPass });
    } catch (e) {
      console.error('receiveStock failed', e);
      r = { ok: false, msg: `Not received — ${e.message || 'request failed'}.` };
    }
    if (!r.ok) { flash(r.msg, true); return; }
    const line = r.new_batch ? `new line added for batch ${lot}` : `added to batch ${lot}`;
    flash(r.quarantined ? `Quarantined ${qty} × ${item.brand} (batch ${lot}) — failed GDSP inspection.` : `Received ${qty} × ${item.brand} into warehouse: ${line}, exp ${expiry}.`, r.quarantined);
    setId(''); setQty(''); setBatch(''); setExpText(''); setChecks({});
  };

  return (
    <Card>
      <CardHeader icon="clipboard-check" eyebrow="GOODS-IN · GDSP" title="Receiving inspection" />
      <GdspNote>Incoming stock is inspected on arrival. Every batch number gets its own line under the drug, with its own expiry. Stock only enters dispensable warehouse quantity when <b>all checks pass</b>; otherwise it is quarantined pending review.</GdspNote>
      <FindBar inv={inv} find={find} setFind={setFind} shown={found.length} total={inv.length} />
      {find.q.trim() && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8, marginBottom: 14, maxHeight: 260, overflowY: 'auto' }}>
          {found.map((d) => (
            <button key={d.id} type="button" aria-pressed={d.id === id} onClick={() => setId(d.id)} className="clk" style={{ textAlign: 'left', padding: '9px 12px', borderRadius: 11, background: g.fill, border: `1px solid ${d.id === id ? g.violet : g.line}`, color: g.head, fontSize: 13, fontWeight: 700 }}>
              <Mark text={d.brand} q={find.q} /> <span style={{ color: g.faint, fontWeight: 400 }}><Mark text={d.strength} q={find.q} /></span>{d.id === id && <span style={{ color: g.violet, fontSize: 11 }}> · chosen</span>}
              <Also d={d} q={find.q} />
            </button>
          ))}
          {found.length === 0 && <Nothing />}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 10, marginBottom: 8 }} className="two-col">
        <label><div style={lbl}>Drug</div>
          <select value={id} onChange={(e) => setId(e.target.value)} style={{ ...field, width: '100%' }}>
            <option value="">Choose a drug ({found.length})</option>
            {choices.map((d) => <option key={d.id} value={d.id}>{d.brand} {d.strength} — {d.supplier}</option>)}
          </select>
        </label>
        <label><div style={lbl}>Quantity</div><input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 120" style={{ ...field, width: '100%' }} /></label>
        <label><div style={lbl}>Batch number</div><input value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="as on the pack" style={{ ...field, width: '100%' }} /></label>
        <label><div style={lbl}>Expiry (month/year)</div><input value={expText} onChange={(e) => setExpText(e.target.value)} placeholder="05/2028" style={{ ...field, width: '100%', borderColor: expText && !expiry ? g.amber : g.line }} /></label>
      </div>
      <div style={{ fontSize: 12, color: g.dim, marginBottom: 12, minHeight: 18 }}>
        {expiry && isExpired(expiry) && <b style={{ color: g.red }}>This batch is already expired. It can only go to quarantine. </b>}
        {lot && known && expiry && known.expiry !== expiry && <b style={{ color: g.amber }}>Batch {lot} is already recorded with expiry {known.expiry}. Check the pack. </b>}
        {lot && known && (!expiry || known.expiry === expiry) && `Batch ${lot} is already in stock (exp ${known.expiry}). The quantity is added to its line.`}
        {lot && !known && item && !isExpired(expiry) && `New batch. It gets its own line under ${item.brand}${expiry ? `, good until the end of ${new Date(`${expiry}-01T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}` : ''}.`}
      </div>
      <div style={{ display: 'grid', gap: 7, marginBottom: 14 }}>
        {INSPECTION_CHECKS.map((c) => {
          const on = passed(c);
          return (
            <label key={c.key} className={c.auto ? undefined : 'clk'} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12.5, color: g.dim, cursor: c.auto ? 'default' : 'pointer' }}>
              <span onClick={c.auto ? undefined : () => setChecks((p) => ({ ...p, [c.key]: !p[c.key] }))} style={{ width: 22, height: 22, borderRadius: 7, display: 'grid', placeItems: 'center', background: on ? g.green : g.fill, border: `1px solid ${on ? g.green : g.line}`, color: g.ink, flexShrink: 0 }}>
                {on && <Icon name="check" size={13} />}
              </span>
              <span>{c.label}{c.auto && <span style={{ color: g.faint }}> (checked from the expiry date)</span>}</span>
            </label>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {allPass
          ? <PrimaryButton icon="package" onClick={submit} style={{ opacity: ready ? 1 : 0.5 }}>Receive into warehouse</PrimaryButton>
          : <button onClick={submit} className="clk" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 18px', borderRadius: 12, fontWeight: 700, fontSize: 13.5, color: g.ink, background: g.gHot, border: 'none', cursor: 'pointer', opacity: ready ? 1 : 0.6 }}><Icon name="triangle-alert" size={16} />Quarantine (inspection failed)</button>}
        <span style={{ fontSize: 11.5, color: g.faint }}>{allPass ? 'All checks passed.' : `${INSPECTION_CHECKS.filter(passed).length}/${INSPECTION_CHECKS.length} checks passed — will quarantine.`}</span>
      </div>
    </Card>
  );
}
const lbl = { fontSize: 11, color: g.faint, fontWeight: 700, marginBottom: 5, letterSpacing: 0.3 };

/* ---------- Expiring & Quarantine ---------- */
const EXPIRING_STATES = [
  { key: 'EXPIRED', label: 'Expired', color: g.red },
  { key: '< 1 MONTH', label: 'Under 1 month', color: g.orange },
  { key: '< 3 MONTHS', label: 'Under 3 months', color: g.amber },
  { key: 'quarantine', label: 'Quarantine', color: g.violet },
];
const inState = (b, key) => (key === 'quarantine' ? b.quarantined > 0 : expiryStatus(b.expiry) === key);
function Expiring({ inv, flash, find, setFind }) {
  const [state, setState] = useState('');
  const [asking, setAsking] = useState(null); // the line waiting for a second tap
  const flagged = batchLines(inv).filter((b) => expiryStatus(b.expiry) !== 'OK' || b.quarantined > 0);
  const found = flagged.filter((b) => matchBatch(b, find));
  const states = EXPIRING_STATES.map((f) => ({ ...f, count: found.filter((b) => inState(b, f.key)).length }));
  const rows = (state ? found.filter((b) => inState(b, state)) : found).sort(byName(find.q, (b) => b.drug));
  const writeOff = async (b) => {
    setAsking(null);
    let r;
    try {
      r = await disposeStock({ id: b.drug.id, batchId: b.id });
    } catch (e) {
      console.error('disposeStock failed', e);
      r = { ok: false, msg: `Write-off failed — ${e.message || 'request failed'}.` };
    }
    flash(r.ok ? `Wrote off ${r.removed ? `${r.removed} × ` : ''}${b.drug.brand} (batch ${b.batch}) — logged to audit.` : (r.msg || 'Write-off failed.'), !r.ok);
  };
  return (
    <Card>
      <CardHeader icon="triangle-alert" eyebrow="GDSP · FEFO" title="Expiring & quarantine" right={<Chip color={g.amber}>{flagged.length} flagged</Chip>} />
      <GdspNote>One line per batch, earliest expiry first. <b>Expired</b> batches can&apos;t be sold and must be written off (documented disposal), which takes them out of the shelf, warehouse and quarantine numbers. Short-dated stock should be prioritised or returned.</GdspNote>
      <FindBar inv={inv} find={find} setFind={setFind} states={states} state={state} setState={setState} shown={rows.length} total={flagged.length} unit="batches" />
      <div style={{ display: 'grid', gap: 8 }}>
        {rows.map((b) => {
          const es = expiryStatus(b.expiry);
          const expired = es === 'EXPIRED';
          const units = b.quarantined + (expired ? b.shelfQty + b.whQty : 0);
          return (
            <div key={b.key} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '11px 13px', borderRadius: 12, background: expired ? tint(g.red, 0.08) : g.fill, border: `1px solid ${expired ? tint(g.red, 0.3) : g.line}` }}>
              <IconTile icon="pill" grad={expired ? g.gHot : g.gViolet} size={34} radius={10} iconSize={16} />
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}><Mark text={b.drug.brand} q={find.q} /> <Mark text={b.drug.strength} q={find.q} /></div>
                <div style={{ fontSize: 11, color: g.faint }}>shelf {b.shelfQty} · WH {b.whQty}{b.quarantined ? ` · quarantined ${b.quarantined}` : ''}</div>
                <Also d={b.drug} batches={[b]} q={find.q} shown={[b.batch]} />
              </div>
              <div style={{ width: 130 }}>
                <div style={{ fontSize: 11, color: g.faint }}>Batch</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}><Mark text={b.batch} q={find.q} /></div>
              </div>
              <div style={{ width: 80 }}>
                <div style={{ fontSize: 11, color: g.faint }}>Expiry</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}><Mark text={b.expiry} q={find.q} isExpiry /></div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, width: 330 }}>
                <StatusBadge color={EXP_COLOR[es]}>{es}</StatusBadge>
                {units === 0 && <span style={{ fontSize: 11, color: g.faint, width: 110, textAlign: 'right' }}>prioritise / return</span>}
                {units > 0 && (asking === b.key ? (
                  <>
                    <GhostButton icon="trash" onClick={() => writeOff(b)} style={{ color: g.red }}>Yes, write off {units}</GhostButton>
                    <GhostButton onClick={() => setAsking(null)}>Keep</GhostButton>
                  </>
                ) : <GhostButton icon="trash" onClick={() => setAsking(b.key)}>Write off {units} {expired ? '' : 'quarantined'}</GhostButton>)}
              </div>
            </div>
          );
        })}
        {flagged.length === 0 && <div style={{ color: g.faint, fontSize: 12.5 }}>No expiring or quarantined stock.</div>}
        {flagged.length > 0 && rows.length === 0 && <Nothing />}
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
  const [find, setFind] = useState(NO_FIND); // kept while moving between the tabs
  const [toast, setToast] = useState(null);
  const who = session?.name || 'Owner';
  const flash = (msg, danger = false) => setToast({ msg, danger });
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  return (
    <>
      <CardHeader icon="boxes" eyebrow="GDSP COMPLIANT" title="Inventory & Warehouse" right={<Chip color={g.cyan} icon="thermometer">Good Distribution & Storage Practice</Chip>} />

      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 16 }}>
        {TABS.map((t) => {
          const on = t.key === tab;
          return <span key={t.key} onClick={() => setTab(t.key)} className="clk" style={{ padding: '7px 13px', borderRadius: 9, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', color: on ? g.ink : g.dim, background: on ? g.violet : g.fill, border: `1px solid ${on ? g.violet : g.line}` }}>{t.label}</span>;
        })}
      </div>

      {tab === 'stock' && <AllStock inv={inv} find={find} setFind={setFind} />}
      {tab === 'dispatch' && <Dispatch inv={inv} who={who} flash={flash} find={find} setFind={setFind} />}
      {tab === 'receive' && <Receiving inv={inv} flash={flash} find={find} setFind={setFind} />}
      {tab === 'expiring' && <Expiring inv={inv} flash={flash} find={find} setFind={setFind} />}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(toast.danger ? g.red : g.green, 0.45)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name={toast.danger ? 'triangle-alert' : 'check'} size={16} style={{ color: toast.danger ? g.red : g.green }} />{toast.msg}
        </div>
      )}
    </>
  );
}
