import { useEffect, useState } from 'react';
import { g, tint } from '../../theme.js';
import Icon from '../../components/Icon.jsx';
import { Chip, GhostButton } from '../../components/atoms.jsx';
import { Card, CardHeader } from '../../components/ui.jsx';
import { SUPPLIERS } from '../../data/drugs.js';
import { SUPPLIER_INFO } from '../../data/inventory.js';
import { useInventory, refreshInventory } from '../../lib/inventory.js';

// Sourcing — the Suppliers & PO area, promoted out of the Inventory tabs into
// its own module (wave 1). Purchase Requests and PR→PO conversion join it with
// the Ph Mall Marketplace build.
export default function Sourcing() {
  const inv = useInventory();
  // stale-while-revalidate, same as Inventory (reorder hints read live stock)
  useEffect(() => { refreshInventory(); }, []);
  const [toast, setToast] = useState(null);
  const flash = (msg) => { setToast(msg); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  return (
    <>
      <CardHeader icon="truck" eyebrow="PROCUREMENT" title="Sourcing — Suppliers & Purchase Orders" right={<Chip color={g.cyan} icon="shield-check">GDSP-compliant supply chain</Chip>} />

      <Card>
        <CardHeader icon="truck" eyebrow="SUPPLY NETWORK" title="Suppliers & purchase orders" right={<Chip color={g.violet}>{SUPPLIERS.length} suppliers</Chip>} />
        <div style={{ display: 'grid', gap: 10 }}>
          {SUPPLIERS.map((s) => {
            const info = SUPPLIER_INFO[s] || {};
            const lowItems = inv.filter((d) => d.supplier === s && d.shelfQty + d.whQty < d.min * 2);
            return (
              <div key={s} style={{ padding: '12px 14px', borderRadius: 12, background: g.fill, border: `1px solid ${g.line}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: g.head }}>{s}</div>
                    <div style={{ fontSize: 11, color: g.faint }}>{info.contact} · {info.mobile} · {info.email}</div>
                  </div>
                  {lowItems.length > 0 && <Chip color={g.amber}>{lowItems.length} to reorder</Chip>}
                  <GhostButton icon="file-text" onClick={() => flash(`PO generated for ${s}${lowItems.length ? ` · ${lowItems.length} line items` : ''} — logged to audit.`)}>Generate PO</GhostButton>
                </div>
                {lowItems.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: 11.5, color: g.dim }}>Reorder: {lowItems.map((d) => `${d.brand} (${d.shelfQty + d.whQty} left)`).join(', ')}</div>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 12, fontSize: 11, color: g.faint }}>
          Purchase Requests and PR → PO conversion land here with the Ph Mall Marketplace build (next waves).
        </div>
      </Card>

      {toast && (
        <div style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 120, padding: '12px 18px', borderRadius: 12, background: g.panelSolid, border: `1px solid ${tint(g.green, 0.4)}`, color: g.text, fontSize: 13, fontWeight: 600, boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', gap: 9, maxWidth: '90vw' }}>
          <Icon name="check" size={16} style={{ color: g.green }} />{toast}
        </div>
      )}
    </>
  );
}
