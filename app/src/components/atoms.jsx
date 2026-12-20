// Small reusable building blocks shared across screens, ported from the
// prototype's primitives (Badge=ne, Button=be, IconTile=at, Field=Yu).
import Icon from './Icon.jsx';
import { g, tint } from '../theme.js';
import emblemSrc from '../assets/therapion-emblem.png';

export function Emblem({ size = 96, className = '', style }) {
  return (
    <img
      src={emblemSrc}
      alt="Therapion emblem"
      width={size}
      height={size}
      className={className}
      style={{ display: 'block', objectFit: 'contain', ...style }}
    />
  );
}

// gradient square holding an icon (login role tiles, landing cards, nav)
export function IconTile({ icon, grad = g.gPrimary, size = 46, radius = 14, iconSize = 20 }) {
  return (
    <div
      style={{
        width: size, height: size, borderRadius: radius, background: grad,
        display: 'grid', placeItems: 'center', color: g.ink, flexShrink: 0,
        boxShadow: '0 8px 22px -8px rgba(155,92,255,0.6)',
      }}
    >
      <Icon name={icon} size={iconSize} />
    </div>
  );
}

export function Chip({ color = g.cyan, icon, children, style, className }) {
  return (
    <span
      className={`chip${className ? ` ${className}` : ''}`}
      style={{
        padding: '3px 10px', fontSize: 11.5, color,
        background: tint(color, 0.12), border: `1px solid ${tint(color, 0.267)}`,
        ...style,
      }}
    >
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

export function BackButton({ onClick, label = 'Back' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="clk hover-rise"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 13px',
        borderRadius: 11, fontWeight: 600, fontSize: 12.5, cursor: 'pointer',
        background: 'transparent', color: g.text, border: `1px solid ${g.line}`,
        transition: '0.18s',
      }}
    >
      <Icon name="chevron-left" size={15} />
      {label}
    </button>
  );
}

export function GhostButton({ onClick, icon, children, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="clk hover-rise"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 13px',
        borderRadius: 11, fontWeight: 600, fontSize: 12.5, cursor: 'pointer',
        background: 'transparent', color: g.text, border: `1px solid ${g.line}`,
        transition: '0.18s', ...style,
      }}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </button>
  );
}

export function PrimaryButton({ onClick, icon = 'arrow-right', children, full, style, type = 'button', disabled = false }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="clk"
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        padding: '11px 18px', borderRadius: 12, fontWeight: 700, fontSize: 13.5,
        color: g.ink, background: g.gPrimary, border: 'none', cursor: disabled ? 'default' : 'pointer',
        boxShadow: '0 8px 22px -10px rgba(155,92,255,0.5)', transition: '0.18s',
        opacity: disabled ? 0.6 : 1, width: full ? '100%' : undefined, ...style,
      }}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}
