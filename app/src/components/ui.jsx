// Larger reusable UI primitives (Card=ie, CardHeader=de, IconTile=at, Badge=ne)
// shared by the dashboard and, later, the other modules.
import { g, tint } from '../theme.js';
import Icon from './Icon.jsx';
import { Chip } from './atoms.jsx';

// Glass surface. variant "kpi" = violet ring + glow; "panel" = soft dark drop shadow.
export function Card({ variant = 'panel', children, style, onClick }) {
  const shadow = variant === 'kpi'
    ? '0 0 0 1px rgba(155,92,255,0.18), 0 18px 40px -22px rgba(155,92,255,0.55)'
    : '0 16px 38px -28px rgba(0,0,0,0.9)';
  return (
    <div
      className={`glass${onClick ? ' clk' : ''}`}
      onClick={onClick}
      style={{ borderRadius: 18, padding: 18, position: 'relative', overflow: 'hidden', boxShadow: shadow, ...style }}
    >
      {children}
    </div>
  );
}

// Icon-tile + eyebrow + title, with an optional node on the right (badge or buttons).
export function CardHeader({ icon, eyebrow, title, subtitle, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <div style={{ width: 42, height: 42, borderRadius: 13, display: 'grid', placeItems: 'center', background: g.panel, border: `1px solid ${g.line}`, color: g.violet, boxShadow: `0 0 22px -6px ${g.violet}` }}>
          <Icon name={icon} size={20} />
        </div>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 2.4, color: g.magenta, fontWeight: 600 }}>{eyebrow}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: g.head }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12, color: g.faint, marginTop: 2 }}>{subtitle}</div>}
        </div>
      </div>
      {right}
    </div>
  );
}

// small count pill (e.g. alert counts)
export function CountBadge({ color = g.amber, children }) {
  return <Chip color={color}>{children}</Chip>;
}

// Inline error + retry — shown when a live fetch (e.g. listDrugs) fails so a
// screen surfaces the failure and a way to recover instead of sitting on a
// permanent fake "Loading…".
export function RetryNotice({ message = 'Something went wrong.', onRetry, style }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '12px 14px', borderRadius: 12, background: g.fill, border: `1px solid ${tint(g.red, 0.32)}`, ...style }}>
      <Icon name="alert-circle" size={15} style={{ color: g.red, flexShrink: 0 }} />
      <span style={{ fontSize: 12.5, color: g.dim, flex: 1, minWidth: 120 }}>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="clk" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 9, fontSize: 12, fontWeight: 700, color: g.head, background: g.panel, border: `1px solid ${g.line}`, cursor: 'pointer' }}>
          <Icon name="refresh-cw" size={13} />Retry
        </button>
      )}
    </div>
  );
}

// outlined status pill (EXPIRED / < 1 MONTH / < 3 MONTHS)
export function StatusBadge({ color, children }) {
  return (
    <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 0.6, padding: '3px 7px', borderRadius: 7, flexShrink: 0, color, border: `1px solid ${color}`, background: 'transparent' }}>
      {children}
    </span>
  );
}

// tiny decorative sparkline (static) — keeps the prototype's KPI look without a chart lib
export function Sparkline({ color = g.violet, points = [14, 11, 13, 9, 12, 7, 10, 5, 8, 4], height = 34 }) {
  const w = 240;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  const coords = points.map((p, i) => `${(i * step).toFixed(1)},${(height - 2 - ((p - min) / span) * (height - 6)).toFixed(1)}`);
  const id = `spark-${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" height={height} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      <polyline points={coords.join(' ')} fill="none" stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KpiTile({ icon, grad, accent = g.violet, delta, deltaColor = g.green, label, value, sub, onClick, spark = true }) {
  return (
    <Card variant="kpi" onClick={onClick}>
      <div style={{ position: 'absolute', right: -22, top: -22, width: 96, height: 96, borderRadius: '50%', background: grad, opacity: 0.14, filter: 'blur(8px)' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: grad, display: 'grid', placeItems: 'center', color: g.ink, boxShadow: '0 8px 22px -8px rgba(155,92,255,0.6)', flexShrink: 0 }}>
          <Icon name={icon} size={20} />
        </div>
        <Chip color={deltaColor} icon="trending-up">{delta}</Chip>
      </div>
      <div style={{ marginTop: 14, fontSize: 12, color: g.dim, fontWeight: 600, letterSpacing: 0.4 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
        <span style={{ fontSize: 26, fontWeight: 800, color: g.head }}>{value}</span>
        {sub && <span style={{ fontSize: 12.5, color: g.dim, fontWeight: 600 }}>{sub}</span>}
      </div>
      {spark && <div style={{ marginTop: 8 }}><Sparkline color={accent} /></div>}
    </Card>
  );
}
