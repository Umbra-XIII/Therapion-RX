// Batches, expiry dates and the search in Inventory (DECISIONS.md, entry 2).
import { describe, expect, it } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { TODAY_YM, isExpired, parseExpiry, stockFrom, takeFirst } from '../../src/lib/batches.js';
import { byName, hiddenMatches, hits, matchText } from '../../src/lib/find.js';
import { expiryStatus, monthsToExpiry, stockStatus } from '../../src/lib/inventory.js';

const month = (offset) => {
  const [y, m] = TODAY_YM.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7);
};
const b = (batch, offset, shelfQty, whQty = 0, quarantined = 0) => ({ batch, expiry: month(offset), shelfQty, whQty, quarantined });

describe('expiry', () => {
  it('a pack is good until the end of its month', () => expect([-1, 0, 1].map((n) => isExpired(month(n)))).toEqual([true, false, false]));
  it('counts months across a new year', () => expect([-13, 0, 14].map((n) => monthsToExpiry(month(n)))).toEqual([-13, 0, 14]));
  it.each([[-1, 'EXPIRED'], [0, '< 1 MONTH'], [1, '< 1 MONTH'], [2, '< 3 MONTHS'], [3, '< 3 MONTHS'], [4, 'OK']])('%s months left is %s', (n, status) => expect(expiryStatus(month(n))).toBe(status));
  it.each([
    ['05/2027', '2027-05'], ['5/27', '2027-05'], ['05-2027', '2027-05'], ['2027-05', '2027-05'], [' 5 / 2027 ', '2027-05'], ['12.28', '2028-12'],
    ['13/2027', null], ['00/2027', null], ['2027', null], ['01/05/2027', null], ['May 2027', null], ['', null],
  ])('reads "%s" as %s', (typed, expiry) => expect(parseExpiry(typed)).toBe(expiry));
});

describe('stock from batches', () => {
  it('counts only in-date stock, and shows the batch sold next', () => {
    const s = stockFrom([b('LATE', 9, 5, 10), b('OLD', -1, 7, 3, 1), b('SOON', 1, 2)]);
    expect(s).toMatchObject({ shelfQty: 7, whQty: 10, quarantined: 1, batch: 'SOON', shelfExpired: null });
    expect(s.batches.map((x) => x.batch)).toEqual(['OLD', 'SOON', 'LATE']);
  });
  it('warns when everything on the shelf is expired, even with good stock in the warehouse', () => {
    expect(stockFrom([b('OLD', -2, 4), b('GOOD', 9, 0, 50)]).shelfExpired).toBe(month(-2));
  });
  it('an empty drug has no stock and no warning', () => expect(stockFrom([b('GONE', -2, 0)])).toMatchObject({ batches: [], shelfQty: 0, batch: null, shelfExpired: null }));
  it('takes the earliest expiry first, skips expired, and never more than there is', () => {
    const drug = stockFrom([b('LATE', 9, 5), b('OLD', -1, 7), b('SOON', 1, 2)]);
    expect(takeFirst(drug, 4).map((x) => [x.batch, x.qty])).toEqual([['SOON', 2], ['LATE', 2]]);
    expect(takeFirst(drug, 99).reduce((n, x) => n + x.qty, 0)).toBe(7);
    expect(takeFirst(drug, 0)).toEqual([]);
  });
  it.each([[0, 'OUT'], [9, 'LOW'], [10, 'OK']])('%s on the shelf with a minimum of 10 is %s', (shelfQty, status) => expect(stockStatus({ shelfQty, min: 10 })).toBe(status));
});

describe('search in Inventory', () => {
  const d = { ...DRUGS.find((x) => x.id === 'augmentin'), batches: [{ batch: 'AUG-1', expiry: '2027-02' }, { batch: 'AUG-2', expiry: '2028-11', supplier: 'Petra Medical Supplies' }] };
  it.each(['aug', 'AMOX', '625', 'aug-2', 'petra', '02/2027', '2/27', '11-2028', '2028-11', d.barcode, 'antibiotics', 'aug 2/27'])('finds the drug by "%s"', (q) => expect(matchText(d, d.batches, q)).toBe(true));
  it.each(['03/2027', 'aug warfarin', 'AUG-3'])('does not find it by "%s"', (q) => expect(matchText(d, d.batches, q)).toBe(false));
  it('marks each place once', () => expect(hits('Augmentin augment', 'aug men')).toEqual([[0, 6], [10, 16]]));
  it('says why a line is there when the match is hidden', () => expect(hiddenMatches(d, d.batches, 'petra').map((x) => x.label)).toEqual(['Supplier']));
  it('puts name matches before ingredient matches', () => {
    const list = [{ brand: 'Other', generic: 'Panadolin' }, { brand: 'Panadol', generic: 'Paracetamol' }];
    expect(list.sort(byName('panadol')).map((x) => x.brand)).toEqual(['Panadol', 'Other']);
  });
});
