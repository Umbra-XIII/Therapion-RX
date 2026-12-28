// Search in Inventory: every word typed must appear somewhere in the drug or its batches. The screen
// highlights the same places this file finds, so a result always shows why it is there.
import { categoryOf } from '../data/drugs.js';

const lower = (s) => String(s || '').toLowerCase();
const words = (q) => lower(q).split(/\s+/).filter(Boolean);

// an expiry is kept as 2027-02; it is also found as printed on the pack: 02/2027, 2/27, 02-2027
function isExpiryOf(expiry, w) {
  const m = w.match(/^(\d{1,2})(?:[/.](\d{0,4})|-(\d{4}))$/);
  if (!m) return false;
  const y = m[2] ?? m[3];
  return expiry.endsWith(`-${m[1].padStart(2, '0')}`) && expiry.startsWith(y.length === 2 && y !== '20' ? `20${y}` : y);
}

// The places in a text that match the search: [[from, to]], in order, without overlap.
export function hits(text, q, isExpiry = false) {
  const t = lower(text);
  const found = [];
  for (const w of words(q)) {
    if (isExpiry && isExpiryOf(t, w)) found.push([0, t.length]);
    for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + w.length)) found.push([i, i + w.length]);
  }
  return found.sort((a, b) => a[0] - b[0]).reduce((out, [from, to]) => {
    const last = out[out.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
    return out;
  }, []);
}

export const supplierOf = (d, b) => b?.supplier || d.supplier || '';
const DETAILS = [['Ingredient', (d) => d.generic], ['Class', (d) => d.klass], ['Category', categoryOf], ['Form', (d) => d.form], ['Barcode', (d) => d.barcode]];

// `batches` are the ones the line stands for: all of the drug's, or one.
export function matchText(d, batches, q) {
  const texts = [d.brand, d.strength, ...DETAILS.map(([, of]) => of(d)), ...(batches.length ? batches : [null]).map((b) => supplierOf(d, b)), ...batches.map((b) => b.batch)];
  return words(q).every((w) => texts.some((t) => lower(t).includes(w)) || batches.some((b) => hits(b.expiry, w, true).length > 0));
}

// Matches the line itself does not show: [{ label, text, isExpiry }]. `shown` holds batch numbers
// already on the line, and 'supplier' when the supplier is.
export function hiddenMatches(d, batches, q, shown = []) {
  const out = DETAILS.map(([label, of]) => ({ label, text: of(d) }));
  if (!shown.includes('supplier')) [...new Set((batches.length ? batches : [null]).map((b) => supplierOf(d, b)))].forEach((text) => out.push({ label: 'Supplier', text }));
  batches.filter((b) => !shown.includes(b.batch)).forEach((b) => {
    out.push({ label: 'Batch', text: b.batch });
    out.push({ label: `Batch ${b.batch}, expiry`, text: b.expiry, isExpiry: true });
  });
  return out.filter((x) => hits(x.text, q, x.isExpiry).length > 0);
}

// Drugs whose name matches come first, then the ingredient, then the rest.
const rank = (d, q) => (hits(d.brand, q).length ? 0 : hits(d.generic, q).length ? 1 : 2);
export const byName = (q, of = (x) => x) => (a, b) => (q.trim() ? rank(of(a), q) - rank(of(b), q) : 0);
