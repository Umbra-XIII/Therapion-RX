// Receiving, moving and writing off stock (DECISIONS.md, entry 2).
import { describe, expect, it } from 'vitest';
import { PHARMACY, month, testPharmacy } from './pharmacy.js';

const p = testPharmacy();
const receive = (args, user = 'storekeeper') => p.call(user, 'receive_stock', { p_drug_id: 'ventolin', p_qty: 10, p_batch: 'NEW-1', p_passed: true, p_expiry: month(12), ...args });
const drug = async () => (await p.rows("select shelf_qty, wh_qty, quarantined_qty, batch, expiry from drugs where id = 'ventolin'"))[0];

describe('receiving a delivery', () => {
  it('puts a new batch in the warehouse, with a movement and an audit entry', async () => {
    await p.setBatches('ventolin', []);
    expect(await receive({ p_batch: ' new-1 ' })).toEqual({ ok: true, quarantined: false, new_batch: true });
    expect(await receive({ p_batch: 'NEW-1', p_qty: 5 })).toEqual({ ok: true, quarantined: false, new_batch: false });
    expect(await p.stock('ventolin')).toEqual({ 'NEW-1': [0, 15, 0] });
    expect(await p.rows("select kind, qty, batch from stock_movements order by qty")).toEqual([{ kind: 'receive', qty: 5, batch: 'NEW-1' }, { kind: 'receive', qty: 10, batch: 'NEW-1' }]);
    expect(await p.rows('select action, actor_name from audit_log limit 1')).toEqual([{ action: 'Stock receive (inspected)', actor_name: 'Test storekeeper' }]);
  });

  it.each([
    ['no batch number', { p_batch: ' ' }], ['no expiry', { p_expiry: null }], ['a month that does not exist', { p_expiry: '2099-13' }],
    ['a full date', { p_expiry: '2099-05-01' }], ['no quantity', { p_qty: 0 }], ['a negative quantity', { p_qty: -3 }], ['an unknown drug', { p_drug_id: 'nothing' }],
  ])('refuses %s', async (_, args) => {
    const before = await p.stock('ventolin');
    expect(await receive(args)).toMatchObject({ ok: false });
    expect(await p.stock('ventolin')).toEqual(before);
  });

  it('refuses a known batch number with another expiry date', async () => {
    await receive({});
    expect(await receive({ p_expiry: month(13) })).toMatchObject({ ok: false, msg: expect.stringContaining('already recorded') });
  });

  it.each([['that failed inspection', { p_passed: false }], ['that is already expired', { p_expiry: month(-1) }]])('puts a delivery %s in quarantine', async (_, args) => {
    await p.setBatches('ventolin', []);
    expect(await receive(args)).toMatchObject({ ok: true, quarantined: true });
    expect(await p.stock('ventolin')).toEqual({ 'NEW-1': [0, 0, 10] });
    expect(await p.rows('select risk from audit_log')).toEqual([{ risk: 'crit' }]);
  });
});

describe('moving stock to the shelf', () => {
  it('moves the earliest expiry first and never moves expired stock', async () => {
    await p.setBatches('ventolin', [
      { batch: 'OLD', expiry: month(-1), wh: 9 }, { batch: 'SOON', expiry: month(2), wh: 4, shelf: 1 }, { batch: 'LATE', expiry: month(9), wh: 10 },
    ]);
    expect(await p.call('storekeeper', 'dispatch_stock', { p_drug_id: 'ventolin', p_qty: 6 })).toMatchObject({ ok: true, moved: 6 });
    expect(await p.stock('ventolin')).toEqual({ OLD: [0, 9, 0], SOON: [5, 0, 0], LATE: [2, 8, 0] });
    expect(await p.call('storekeeper', 'dispatch_stock', { p_drug_id: 'ventolin', p_qty: 99 })).toMatchObject({ ok: true, moved: 8 });
    expect(await p.call('storekeeper', 'dispatch_stock', { p_drug_id: 'ventolin', p_qty: 1 })).toMatchObject({ ok: false });
  });
});

describe('writing off', () => {
  it('removes expired and quarantined stock, and leaves good stock alone', async () => {
    await p.setBatches('ventolin', [
      { batch: 'OLD', expiry: month(-1), shelf: 2, wh: 3, quarantined: 1 }, { batch: 'GOOD', expiry: month(9), shelf: 5, wh: 5, quarantined: 4 },
    ]);
    expect(await p.call('storekeeper', 'dispose_stock', { p_drug_id: 'ventolin' })).toEqual({ ok: true, removed: 10 });
    expect(await p.stock('ventolin')).toEqual({ GOOD: [5, 5, 0], OLD: [0, 0, 0] });
    expect(await p.call('storekeeper', 'dispose_stock', { p_drug_id: 'ventolin' })).toMatchObject({ ok: false });
  });

  it('can take one batch only', async () => {
    await p.setBatches('ventolin', [{ batch: 'OLD-1', expiry: month(-2), shelf: 2 }, { batch: 'OLD-2', expiry: month(-1), shelf: 3 }]);
    const [{ id }] = await p.rows("select id from drug_batches where batch = 'OLD-1'");
    expect(await p.call('storekeeper', 'dispose_stock', { p_drug_id: 'ventolin', p_batch_id: id })).toEqual({ ok: true, removed: 2 });
    expect(await p.stock('ventolin')).toEqual({ 'OLD-1': [0, 0, 0], 'OLD-2': [3, 0, 0] });
  });
});

describe('around stock', () => {
  it('roles without Inventory cannot receive, move or write off', async () => {
    for (const role of ['assistant', 'accountant', 'delivery']) {
      await expect(receive({}, role), role).rejects.toThrow(/not authorized/);
      await expect(p.call(role, 'dispatch_stock', { p_drug_id: 'ventolin', p_qty: 1 }), role).rejects.toThrow(/not authorized/);
      await expect(p.call(role, 'dispose_stock', { p_drug_id: 'ventolin' }), role).rejects.toThrow(/not authorized/);
    }
  });

  it('the totals on the drug always follow its batches', async () => {
    await p.setBatches('ventolin', [{ batch: 'OLD', expiry: month(-1), shelf: 2 }, { batch: 'GOOD', expiry: month(9), shelf: 5, wh: 7, quarantined: 1 }]);
    expect(await drug()).toEqual({ shelf_qty: 7, wh_qty: 7, quarantined_qty: 1, batch: 'GOOD', expiry: month(9) });
    await p.sell('assistant', { ventolin: 2 });
    expect(await drug()).toMatchObject({ shelf_qty: 5, wh_qty: 7 });
  });

  it('a batch can never go below zero', async () => {
    await expect(p.db.query("update drug_batches set shelf_qty = -1 where drug_id = 'ventolin'")).rejects.toThrow(/check constraint/);
  });

  it('a new drug with opening stock gets its first batch', async () => {
    await p.rows(`insert into drugs (pharmacy_id, id, brand, generic, type, price, cost, shelf_qty, wh_qty, expiry, batch)
      values ($1, 'new', 'New', 'Newdrug', 'OTC', 1, 0.5, 3, 4, $2, ' ab-1 ')`, [PHARMACY, month(5)]);
    expect(await p.stock('new')).toEqual({ 'AB-1': [3, 4, 0] });
  });
});
