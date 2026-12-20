import { g } from '../../theme.js';
import { Chip, IconTile } from '../../components/atoms.jsx';
import { Card, CardHeader } from '../../components/ui.jsx';

// Ph Mall Marketplace — wave-1 teaser. The founder's marketplace suite
// (products list, market search, offers, selling) lands here in later waves.
const BLOCKS = [
  { icon: 'store', grad: g.gPrimary, title: 'Ph Mall products list', text: 'Browse the marketplace catalog across suppliers and pharmacies.' },
  { icon: 'search', grad: g.gCyan, title: 'Search the Mall Market', text: 'Find products, brands and suppliers across the whole mall.' },
  { icon: 'tag', grad: g.gViolet, title: 'Special & exclusive offers', text: 'Deals negotiated for Therapion pharmacies — including flash sales.' },
  { icon: 'arrow-right-left', grad: g.gTeal, title: 'Purchase Requests → Orders', text: 'Raise PRs from low stock and convert them into supplier POs.' },
  { icon: 'boxes', grad: g.gHot, title: 'Sell on Ph Mall', text: 'List your own surplus stock for other pharmacies to buy.' },
];

export default function Marketplace() {
  return (
    <>
      <CardHeader icon="store" eyebrow="PH MALL" title="Marketplace" right={<Chip color={g.magenta} icon="sparkles">Coming soon</Chip>} />
      <Card>
        <div style={{ fontSize: 13, color: g.dim, lineHeight: 1.65, maxWidth: 640 }}>
          <b style={{ color: g.head }}>Ph Mall</b> is Therapion&apos;s pharmacy marketplace — one place to source,
          compare and trade stock across suppliers and sister pharmacies. The founder&apos;s detailed specs land
          wave by wave; here&apos;s what this station will hold:
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10, marginTop: 16 }}>
          {BLOCKS.map((b) => (
            <div key={b.title} style={{ display: 'flex', gap: 11, padding: '13px 14px', borderRadius: 13, background: g.fill, border: `1px solid ${g.line}` }}>
              <IconTile icon={b.icon} grad={b.grad} size={38} radius={11} iconSize={17} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: g.head }}>{b.title}</div>
                <div style={{ fontSize: 11.5, color: g.dim, marginTop: 3, lineHeight: 1.5 }}>{b.text}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
