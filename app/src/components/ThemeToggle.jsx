import Icon from './Icon.jsx';
import { g } from '../theme.js';

// Corner toggle: shows a sun while dark (click → light), a moon while light.
// `label` renders the target-mode word next to the icon (used in the app header).
export default function ThemeToggle({ theme, onToggle, label = false, style }) {
  const dark = theme !== 'light';
  return (
    <button
      type="button"
      onClick={onToggle}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="clk hover-rise"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 7,
        padding: label ? '8px 13px' : 8,
        borderRadius: 11, background: g.fill, border: `1px solid ${g.line}`,
        color: g.text, fontWeight: 700, fontSize: 12.5, lineHeight: 1, cursor: 'pointer',
        ...style,
      }}
    >
      <Icon name={dark ? 'sun' : 'moon'} size={15} style={{ color: dark ? g.amber : g.violet }} />
      {label && <span className="tt-label">{dark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
