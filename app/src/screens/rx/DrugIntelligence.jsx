import { useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, IconTile } from '../../components/atoms.jsx';
import { Card, CardHeader, RetryNotice } from '../../components/ui.jsx';
import { pregColor, SEV_COLOR, typeColor, typeGrad } from '../../data/drugs.js';
import { listDrugs } from '../../lib/db.js';
import useLoad from '../../lib/useLoad.js';

function DrugRow({ drug, selected, onSelect }) {
  return (
    <div
      onClick={onSelect}
      className="clk"
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, cursor: 'pointer',
        background: selected ? tint(g.violet, 0.12) : g.fill,
        border: `1px solid ${selected ? g.violet : g.line}`,
      }}
    >
      <IconTile icon="pill" grad={typeGrad(drug.type)} size={32} radius={9} iconSize={16} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{drug.brand}</div>
        <div style={{ fontSize: 11, color: g.faint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{drug.generic} · {drug.strength}</div>
      </div>
      <Chip color={typeColor(drug.type)}>{drug.type}</Chip>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div style={{ padding: '9px 11px', borderRadius: 10, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
      <div style={{ fontSize: 10, color: g.faint, fontWeight: 700, letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: g.head, marginTop: 2 }}>{value}</div>
    </div>
  );
}

function InfoCard({ icon, title, children }) {
  return (
    <div style={{ padding: 12, borderRadius: 12, background: g.fill, border: `1px solid ${g.lineSoft}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6, color: g.dim }}>
        <Icon name={icon} size={14} />
        <span style={{ fontSize: 12, fontWeight: 700, color: g.head, letterSpacing: 0.3 }}>{title}</span>
      </div>
      <div style={{ fontSize: 12.5, color: g.dim, lineHeight: 1.5 }}>{children}</div>
    </div>
  );
}

function DrugDetail({ drug }) {
  return (
    <Card variant="kpi">
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 13, marginBottom: 16 }}>
        <IconTile icon="pill" grad={g.gPrimary} size={52} radius={15} iconSize={24} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: g.head }}>{drug.brand}</div>
          <div style={{ fontSize: 13, color: g.dim }}>{drug.generic} · {drug.strength} · {drug.form}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <Chip color={g.violet}>{drug.klass}</Chip>
            <Chip color={typeColor(drug.type)}>{drug.type}</Chip>
            <Chip color={pregColor(drug.preg)} icon="baby">Preg: {drug.preg}</Chip>
            {drug.insured && <Chip color={g.cyan} icon="credit-card">Insured</Chip>}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: g.cyan }}>JD {drug.price.toFixed(2)}</div>
          <div style={{ fontSize: 11, color: g.faint }}>cost JD {drug.cost.toFixed(2)} · margin {drug.margin}%</div>
        </div>
      </div>

      {/* stat grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
        <Stat label="PHARMACY STOCK" value={drug.shelfQty} />
        <Stat label="WAREHOUSE" value={drug.whQty} />
        <Stat label="MIN LEVEL" value={drug.min} />
        <Stat label="EXPIRY" value={drug.expiry || '—'} />
        <Stat label="BATCH" value={drug.batch || '—'} />
        <Stat label="SHELF LOC" value={drug.shelfLoc} />
        <Stat label="BARCODE" value={drug.barcode} />
        <Stat label="ORIGIN" value={drug.origin} />
        <Stat label="SUPPLIER (LOCAL)" value={drug.supplier} />
      </div>

      {/* dosing / timing / food / pregnancy */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <InfoCard icon="syringe" title="Dosing">{drug.dosing}</InfoCard>
        <InfoCard icon="clock" title="Timing">
          {drug.timing}
          <div style={{ marginTop: 5, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {drug.slots.map((s) => <Chip key={s} color={g.cyan}>{s}</Chip>)}
          </div>
        </InfoCard>
        <InfoCard icon="utensils" title="Food interaction">{drug.food}</InfoCard>
        <InfoCard icon="baby" title="Pregnancy">{drug.pregnancy}</InfoCard>
      </div>

      {/* side effects */}
      <div style={{ marginTop: 10 }}>
        <InfoCard icon="triangle-alert" title="Side effects">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {drug.sideEffects.map((s) => <Chip key={s} color={g.coral}>{s}</Chip>)}
          </div>
        </InfoCard>
      </div>

      {/* interactions */}
      <div style={{ marginTop: 10 }}>
        <InfoCard icon="workflow" title="Known interactions">
          {drug.interactions.length === 0 ? (
            'No major interactions on file.'
          ) : (
            drug.interactions.map((it, i) => (
              <div key={i} style={{ fontSize: 12.5, marginBottom: 4 }}>
                <Chip color={SEV_COLOR[it.sev]}>{it.sev}</Chip>{' '}
                <b style={{ color: g.head }}>{it.drug}</b> — {it.text}
              </div>
            ))
          )}
        </InfoCard>
      </div>
    </Card>
  );
}

export default function DrugIntelligence() {
  const { data: drugs, error, retry: load } = useLoad(listDrugs, []);
  const [selected, setSelected] = useState(null);
  const [q, setQ] = useState('');

  const drug = drugs.find((d) => d.id === selected) || drugs[0] || null;

  const needle = q.trim().toLowerCase();
  const filtered = needle
    ? drugs.filter((d) => `${d.brand} ${d.generic} ${d.klass}`.toLowerCase().includes(needle))
    : drugs;

  return (
    <>
      <CardHeader icon="pill" eyebrow="RX AI" title="Drug Intelligence Database" subtitle={`${drugs.length} SKUs · live profiles`} />
      <div className="drugs-2col">
        <div>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <span style={{ position: 'absolute', left: 12, top: 9, color: g.faint }}><Icon name="search" size={15} /></span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search drug / class…"
              style={{ width: '100%', padding: '9px 13px 9px 36px', borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`, color: g.text, fontSize: 13.5 }}
            />
          </div>
          <div style={{ display: 'grid', gap: 7, maxHeight: 'calc(100vh - 250px)', overflowY: 'auto', paddingRight: 4 }}>
            {filtered.map((d) => (
              <DrugRow key={d.id} drug={d} selected={d.id === selected} onSelect={() => setSelected(d.id)} />
            ))}
            {filtered.length === 0 && (
              error ? (
                <RetryNotice message={error} onRetry={load} />
              ) : (
                <div style={{ fontSize: 12.5, color: g.faint, padding: '10px 4px' }}>
                  {drugs.length === 0 ? 'Loading drug catalog…' : `No drugs match "${q}".`}
                </div>
              )
            )}
          </div>
        </div>
        {drug ? <DrugDetail drug={drug} /> : (
          <Card variant="kpi">
            {error
              ? <RetryNotice message={error} onRetry={load} />
              : <div style={{ fontSize: 12.5, color: g.faint, padding: 12 }}>Loading drug catalog…</div>}
          </Card>
        )}
      </div>
    </>
  );
}
