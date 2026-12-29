// Completing a sale: prices, discounts, stock, and what is written down.
import { describe, expect, it } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { month, testPharmacy } from './pharmacy.js';

const p = testPharmacy();
const price = (id) => DRUGS.find((d) => d.id === id).price;
const cost = (id) => DRUGS.find((d) => d.id === id).cost;
const nothingSaved = async () => expect([await p.count('sales'), await p.count('sale_items'), await p.count('stock_movements')]).toEqual([0, 0, 0]);

describe('prices', () => {
  it('uses the price and cost in the database and saves the right totals', async () => {
    const r = await p.sell('assistant', { panadol: 3, losec: 2 });
    const subtotal = 3 * price('panadol') + 2 * price('losec');
    expect(r).toMatchObject({ ok: true, items: 2, units: 5 });
    expect(r.total).toBeCloseTo(subtotal, 2);
    const [s] = await p.rows('select * from sales');
    expect(Number(s.subtotal)).toBeCloseTo(subtotal, 2);
    expect(Number(s.profit)).toBeCloseTo(subtotal - 3 * cost('panadol') - 2 * cost('losec'), 2);
  });

  it('a price sent by the screen is ignored', async () => {
    const r = await p.call('assistant', 'complete_sale', { p_tx: 'TX-1', p_allergy_status: 'none', p_items: [{ drug_id: 'panadol', qty: 1, price: 0, unit_price: 0 }] });
    expect(r.total).toBeCloseTo(price('panadol'), 2);
  });

  it.each([[10, 0.9], [0, 1], [100, 0], [-50, 1], [250, 0], [null, 1]])('a discount of %s%% leaves %s of the price', async (discount, left) => {
    const r = await p.sell('assistant', { lipitor: 5 }, { p_discount_pct: discount });
    expect(r.total).toBeCloseTo(5 * price('lipitor') * left, 2);
  });

  it('the discount is taken off the profit too', async () => {
    await p.sell('assistant', { lipitor: 1 }, { p_discount_pct: 20 });
    const [s] = await p.rows('select profit, total from sales');
    expect(Number(s.profit)).toBeCloseTo(price('lipitor') * 0.8 - cost('lipitor'), 2);
  });
});

describe('a sale is all or nothing', () => {
  it.each([
    ['no transaction number', { panadol: 1 }, { p_tx: '' }, /Missing transaction number/],
    ['an empty basket', {}, {}, /basket is empty/],
    ['only a zero quantity', { panadol: 0 }, {}, /basket is empty/],
    ['a negative quantity', { panadol: -5 }, {}, /basket is empty/],
    ['a drug that does not exist', { panadol: 1, nothing: 1 }, {}, /Item not found/],
    ['more than the shelf holds', { losec: 1, panadol: 100000 }, {}, /Not enough in-date stock/],
  ])('refuses %s and saves nothing', async (_, basket, args, msg) => {
    const before = await p.stock('losec');
    expect(await p.sell('assistant', basket, args)).toMatchObject({ ok: false, msg: expect.stringMatching(msg) });
    await nothingSaved();
    expect(await p.stock('losec')).toEqual(before);
  });

  it('counts the same drug on two lines together', async () => {
    await p.setBatches('panadol', [{ batch: 'A', expiry: month(6), shelf: 10 }]);
    const items = [{ drug_id: 'panadol', qty: 6 }, { drug_id: 'panadol', qty: 6 }];
    expect(await p.call('assistant', 'complete_sale', { p_tx: 'TX-1', p_items: items, p_allergy_status: 'none' })).toMatchObject({ ok: false });
    await nothingSaved();
  });

  it('only roles with the point of sale can sell', async () => {
    for (const role of ['accountant', 'storekeeper', 'auditor']) await expect(p.sell(role, { panadol: 1 }), role).rejects.toThrow(/not authorized/);
    for (const role of ['owner', 'pharmacist', 'assistant', 'delivery']) expect(await p.sell(role, { panadol: 1 }), role).toMatchObject({ ok: true });
  });
});

describe('batches: first expired, first out', () => {
  it('takes the earliest expiry first and records every batch it used', async () => {
    await p.setBatches('panadol', [
      { batch: 'LATE', expiry: month(12), shelf: 10 }, { batch: 'SOON', expiry: month(1), shelf: 4 }, { batch: 'OLD', expiry: month(-1), shelf: 7 },
    ]);
    expect(await p.sell('assistant', { panadol: 6 })).toMatchObject({ ok: true, units: 6 });
    expect(await p.stock('panadol')).toEqual({ LATE: [8, 0, 0], OLD: [7, 0, 0], SOON: [0, 0, 0] });
    expect(await p.rows('select batch, expiry, qty from sale_items order by expiry')).toEqual([
      { batch: 'SOON', expiry: month(1), qty: 4 }, { batch: 'LATE', expiry: month(12), qty: 2 },
    ]);
    expect(await p.rows("select batch, qty from stock_movements where kind = 'dispense' order by qty")).toEqual([{ batch: 'LATE', qty: 2 }, { batch: 'SOON', qty: 4 }]);
  });

  it('a pack can be sold until the end of its expiry month', async () => {
    await p.setBatches('panadol', [{ batch: 'A', expiry: month(0), shelf: 1 }]);
    expect(await p.sell('assistant', { panadol: 1 })).toMatchObject({ ok: true });
  });

  it('expired medicine cannot be sold by anyone, with any answer, or as an emergency', async () => {
    await p.setBatches('panadol', [{ batch: 'OLD', expiry: month(-1), shelf: 5 }]);
    const text = `Expired stock: Panadol (exp ${month(-1)})`;
    for (const role of ['owner', 'pharmacist', 'assistant', 'delivery']) {
      const r = await p.sell(role, { panadol: 1 }, { p_override: true, p_reason: 'needed now', p_answers: { [text]: { answer: 'needed now', emergency: true } } });
      expect(r, role).toMatchObject({ ok: false, blocked: true, msg: expect.stringContaining('Expired medicine cannot be sold') });
      expect(r.warnings.map((w) => w.text)).toEqual([text]);
    }
    await nothingSaved();
  });

  it('warehouse and quarantined stock cannot be sold from the counter', async () => {
    await p.setBatches('panadol', [{ batch: 'A', expiry: month(6), wh: 50, quarantined: 20 }]);
    expect(await p.sell('assistant', { panadol: 1 })).toMatchObject({ ok: false, msg: expect.stringContaining('Dispatch from the warehouse first') });
  });
});

describe('the allergy question', () => {
  it('a sale waits until someone asked', async () => {
    for (const args of [{ p_allergy_status: null }, { p_allergy_status: 'listed', p_allergies: [' '] }, { p_allergy_status: 'profile' }, { p_patient_id: 'T-NEW' }]) {
      expect(await p.sell('assistant', { panadol: 1 }, args), JSON.stringify(args)).toMatchObject({ ok: false, msg: expect.stringContaining('Ask about allergies first') });
    }
    await nothingSaved();
  });

  it.each([
    [{ p_allergy_status: 'none' }, 'none', null],
    [{ p_allergy_status: 'not_asked' }, 'not_asked', null],
    [{ p_allergy_status: 'listed', p_allergies: ['Macrolides', ' Macrolides ', ''] }, 'listed', ['Macrolides']],
    [{ p_patient_id: 'T-PLAIN' }, 'profile', null],
    [{ p_patient_id: 'T-PEN', p_allergy_status: 'none' }, 'profile', null],
  ])('keeps the answer on the sale: %o', async (args, status, allergies) => {
    expect(await p.sell('assistant', { panadol: 1 }, args)).toMatchObject({ ok: true });
    expect(await p.rows('select allergy_status, allergies from sales')).toEqual([{ allergy_status: status, allergies }]);
  });
});

describe('reports', () => {
  it('the daily totals and best sellers add up, also with more than 50 sales', async () => {
    for (let i = 0; i < 60; i++) await p.sell('assistant', { panadol: 2 });
    const [day] = await p.as('accountant', 'select revenue, transactions from v_sales_daily');
    expect(Number(day.revenue)).toBeCloseTo(120 * price('panadol'), 2);
    expect(Number(day.transactions)).toBe(60);
    const [top] = await p.as('accountant', 'select brand, units from v_top_sellers');
    expect([top.brand, Number(top.units)]).toEqual(['Panadol', 120]);
  });
});
