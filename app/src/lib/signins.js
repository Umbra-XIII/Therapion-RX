// Sign-in audit trail kept in localStorage (key: thp_signins), mirroring the
// prototype. In-memory/demo only — production persistence lives server-side.
const KEY = 'thp_signins';

export function recordSignin({ app, role, name }) {
  let arr;
  try { arr = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { arr = []; }
  arr.unshift({ app, role, name, ts: Date.now() });
  try { localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 20))); } catch { /* storage blocked */ }
}

export function lastSignins(n = 4) {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]').slice(0, n);
  } catch {
    return [];
  }
}

// "Fri, 20 Jun · 14:32"
export function formatSignin(ts) {
  const d = new Date(ts);
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}
