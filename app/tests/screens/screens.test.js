// @vitest-environment jsdom
// Every screen opens for every role that may see it, and the main tasks outside the cash screen work.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACADEMY_NAV } from '../../src/data/academy-nav.js';
import { MCQ_BANK } from '../../src/data/academy.js';
import { RX_NAV } from '../../src/data/nav.js';
import { DEFAULT_PERMS, allowedNav } from '../../src/data/perms.js';
import { month } from '../db/pharmacy.js';
import { testApp } from './app.js';

const app = testApp();
const { p } = app;
const noop = () => {};
const shell = { theme: 'dark', onToggleTheme: noop, onSignOut: noop };
const pill = (item) => document.querySelector(`button.navpill[title="${item.label}"]`);
const pills = () => [...document.querySelectorAll('button.navpill')].map((b) => b.title);

describe('every screen opens without an error', () => {
  let errors;
  beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(noop); });
  afterEach(() => errors.mockRestore());

  const visit = async (items) => {
    for (const item of items) {
      await vi.waitFor(() => expect(pill(item), item.label).toBeTruthy());
      pill(item).click();
      await vi.waitFor(() => expect(pill(item).getAttribute('aria-current')).toBe('page'));
      await app.settled();
      await new Promise((done) => { setTimeout(done, 30); });
      expect(errors.mock.calls.map((c) => c.join(' ')), item.label).toEqual([]);
    }
  };

  it.each(Object.keys(DEFAULT_PERMS))('pharmacy, as %s', async (role) => {
    await p.sell('pharmacist', { panadol: 2 });
    await p.call('pharmacist', 'hold_sale', { p_items: p.items({ brufen: 1, marevan: 1 }), p_label: 'Someone' });
    await app.open(role, 'RxApp', shell);
    const items = RX_NAV.filter((x) => allowedNav(role, DEFAULT_PERMS).has(x.key));
    await vi.waitFor(() => expect(pills()).toEqual(items.map((x) => x.label)));
    await visit(items);
  }, 30000);

  it.each(['academic', 'student'])('Academy, as %s', async (role) => {
    await app.open(role, 'AcademyApp', shell);
    await visit(ACADEMY_NAV.filter((x) => x.roles.includes(role)));
  });
});

describe('Inventory', () => {
  const fill = async (expiry) => {
    await app.open('storekeeper', 'rx/Inventory');
    await app.click('Receiving');
    await vi.waitFor(() => expect(document.querySelector('option[value=ventolin]')).toBeTruthy());
    const drug = [...document.querySelectorAll('select')].findIndex((s) => s.querySelector('option[value=ventolin]'));
    document.querySelectorAll('select')[drug].id = 'drug';
    await app.write('#drug', 'ventolin');
    await app.write('input[placeholder="e.g. 120"]', '30');
    await app.write('input[placeholder="as on the pack"]', 'sal-9');
    await app.write('input[placeholder="05/2028"]', expiry);
  };
  const printed = (ym) => `${ym.slice(5)}/${ym.slice(0, 4)}`;

  it('a delivery that passes every check goes to the warehouse as its own batch', async () => {
    await fill(printed(month(24)));
    document.querySelectorAll('label.clk > span:first-child').forEach((x) => x.click());
    await app.click('Receive into warehouse');
    await app.see('Received 30 × Ventolin into warehouse');
    expect((await p.stock('ventolin'))['SAL-9']).toEqual([0, 30, 0]);
  });

  it('a delivery with a check missing goes to quarantine', async () => {
    await fill(printed(month(24)));
    await app.see('will quarantine');
    await app.click('Quarantine');
    await app.see('Quarantined 30 × Ventolin');
    expect((await p.stock('ventolin'))['SAL-9']).toEqual([0, 0, 30]);
  });
});

describe('Academy exam', () => {
  it('a teacher assigns it, a student answers it, and the server scores it', async () => {
    await app.open('academic', 'academy/ExamEngine');
    await app.click('Assign paper to students');
    await app.see('Paper assigned');
    await app.open('student', 'academy/ExamEngine');
    expect(app.button('Assign paper')).toBeUndefined();
    await app.click('Load assigned paper');
    await app.see(MCQ_BANK[0].q);
    const blocks = MCQ_BANK.map((q) => [...document.querySelectorAll('div')].filter((d) => d.textContent.includes(q.q) && q.opts.every((o) => d.textContent.includes(o))).at(-1));
    // everything right except the first question
    MCQ_BANK.forEach((q, i) => blocks[i].querySelectorAll('.clk')[i === 0 ? (q.answer + 1) % q.opts.length : q.answer].click());
    await app.click('Submit paper');
    await app.see(`Scored ${MCQ_BANK.length - 1}/${MCQ_BANK.length}`);
  });
});

// KNOWN PROBLEMS: `it.fails` passes while the problem exists and fails once it is fixed; then change it to `it`.
describe('known problems', () => {
  it('Sales: the monthly totals are right for a small number of sales', async () => {
    for (let i = 0; i < 5; i++) await p.sell('assistant', { panadol: 1 });
    await app.open('accountant', 'rx/Sales');
    await app.see('JD 7.00');
  });
  it.fails('Sales: the monthly totals count more than 50 sales', async () => {
    for (let i = 0; i < 60; i++) await p.sell('assistant', { panadol: 1 });
    await app.open('accountant', 'rx/Sales');
    await app.see('JD 84.00');
  }, 15000);

  const printPlan = async (brand) => {
    let page = '';
    const open = vi.spyOn(window, 'open').mockReturnValue({ document: { write: (html) => { page += html; }, close: noop }, print: noop });
    await app.open('assistant', 'rx/POS');
    await app.write('input[placeholder^="e.g. Ciprobay"]', brand);
    await app.click(brand);
    await app.click('Print');
    open.mockRestore();
    return page;
  };
  it('Dosing schedule: a medicine for the morning and evening prints both times', async () => {
    expect(await printPlan('Augmentin')).toContain('08:00 (morning), 20:00 (evening)');
  });
  it.fails('Dosing schedule: a medicine for the evening prints the evening', async () => {
    expect(await printPlan('Marevan')).toContain('20:00 (evening)');
  });
  it.fails('Dosing schedule: a medicine taken when needed does not print fixed times', async () => {
    expect(await printPlan('Panadol')).not.toContain('08:00');
  });
});
