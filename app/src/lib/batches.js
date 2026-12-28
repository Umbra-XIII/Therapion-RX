// Stock per batch (migration 0018). Every batch of a drug has its own expiry and
// quantities; the rules here mirror the server's, which has the last word.
// Why it works this way: DECISIONS.md, entry 2.

// "today" for expiry maths (YYYY-MM, local time).
const now = new Date();
export const TODAY_YM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
export const isExpired = (expiry) => !!expiry && expiry < TODAY_YM;

const sum = (rows, key) => rows.reduce((n, b) => n + b[key], 0);

// A drug's stock worked out from its batches. shelfQty and whQty count in-date
// stock only. batch/expiry are the batch that is sold next. shelfExpired is the
// expiry to warn about when the shelf holds nothing in date.
export function stockFrom(rows) {
  const batches = rows
    .filter((b) => b.shelfQty + b.whQty + b.quarantined > 0)
    .sort((a, b) => a.expiry.localeCompare(b.expiry) || (a.receivedAt || '').localeCompare(b.receivedAt || '') || a.batch.localeCompare(b.batch));
  const good = batches.filter((b) => !isExpired(b.expiry));
  const onShelf = batches.filter((b) => b.shelfQty > 0);
  const next = good.find((b) => b.shelfQty > 0) || good.find((b) => b.whQty > 0) || batches[0];
  return {
    batches,
    shelfQty: sum(good, 'shelfQty'),
    whQty: sum(good, 'whQty'),
    quarantined: sum(batches, 'quarantined'),
    batch: next?.batch ?? null,
    expiry: next?.expiry ?? null,
    shelfExpired: onShelf.length > 0 && onShelf.every((b) => isExpired(b.expiry)) ? onShelf[0].expiry : null,
  };
}

// Which batches to take, first expiry first: [{ batch, expiry, qty }]. `place` is
// 'shelfQty' for a sale and 'whQty' for a dispatch.
export function takeFirst(drug, qty, place = 'shelfQty') {
  let left = qty;
  const out = [];
  for (const b of drug.batches) {
    if (left <= 0) break;
    if (isExpired(b.expiry) || b[place] <= 0) continue;
    const n = Math.min(left, b[place]);
    out.push({ batch: b.batch, expiry: b.expiry, qty: n });
    left -= n;
  }
  return out;
}

// Reads an expiry as printed on the pack (05/2027, 5/27, 05-2027, 2027-05) and
// returns 'YYYY-MM', or null when it is not a month and a year.
export function parseExpiry(text) {
  const t = text.trim();
  const iso = t.match(/^(\d{4})[-/.](\d{1,2})$/);
  const m = iso ? [null, iso[2], iso[1]] : t.match(/^(\d{1,2})\s*[-/. ]\s*(\d{4}|\d{2})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return null;
  return `${m[2].length === 2 ? '20' : ''}${m[2]}-${m[1].padStart(2, '0')}`;
}
