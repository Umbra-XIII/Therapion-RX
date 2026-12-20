// Therapion design tokens — ported 1:1 from the prototype's `g` object.
// Neutrals resolve to CSS variables (themed light/dark in index.css);
// accents and gradients are literal so they read identically in both themes.
export const g = {
  // neutral surfaces & text (themed via CSS variables)
  bg: 'var(--bg)',
  bg2: 'var(--bg2)',
  panel: 'var(--panel)',
  panel2: 'var(--panel2)',
  panelSolid: 'var(--panelSolid)',
  line: 'var(--line)',
  lineSoft: 'var(--lineSoft)',
  text: 'var(--text)',
  dim: 'var(--dim)',
  faint: 'var(--faint)',
  head: 'var(--head)',
  fill: 'var(--fill)',
  track: 'var(--track)',
  track2: 'var(--track2)',
  glass: 'var(--glass)',

  // accent palette
  blue: '#4b6dff',
  indigo: '#6a5cff',
  violet: '#9b5cff',
  purple: '#b15cff',
  magenta: '#ff2ea6',
  pink: '#ff5ec4',
  cyan: '#27e0ff',
  teal: '#19e3c4',
  coral: '#ff6a4d',
  amber: '#ffb020',
  orange: '#ff8c42',
  red: '#ff4d6d',
  green: '#1fd6a0',

  // gradients
  gPrimary: 'linear-gradient(135deg,#4b6dff 0%,#9b5cff 46%,#ff2ea6 100%)',
  gCyan: 'linear-gradient(135deg,#27e0ff 0%,#4b6dff 100%)',
  gHot: 'linear-gradient(135deg,#ff2ea6 0%,#ff6a4d 100%)',
  gViolet: 'linear-gradient(135deg,#6a5cff 0%,#b15cff 100%)',
  gTeal: 'linear-gradient(135deg,#19e3c4 0%,#27e0ff 100%)',

  // near-black used for text/icons sitting on top of a bright gradient
  ink: '#0a0710',
};

// helper: a translucent tint of an accent (for chips / soft fills)
export const tint = (hex, a = 0.12) => {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16);
  const gg = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${gg},${b},${a})`;
};

export default g;
