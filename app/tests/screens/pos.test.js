// @vitest-environment jsdom
// The cash screen, from the first click to what is saved in the database.
import { describe, expect, it } from 'vitest';
import { month } from '../db/pharmacy.js';
import { testApp } from './app.js';

const app = testApp();
const { p } = app;
const PAIR = 'Major interaction: Brufen ↔ Marevan';
const QUESTION = 'What did you do to make this safe for the patient?';

async function add(...brands) {
  for (const brand of brands) {
    await app.write('input[placeholder^="e.g. Ciprobay"]', brand);
    await app.click(brand);
    await app.see(`${brand} `);
  }
}
const canComplete = () => Boolean(app.button('Complete dispense'));

describe('a normal sale', () => {
  it('sells, moves the stock and saves the total shown on the screen', async () => {
    await app.open('assistant', 'rx/POS');
    await add('Panadol', 'Losec');
    await app.click('+');
    await app.click('20%');
    await app.click('No known allergies');
    await app.see('TOTALJD 4.32'); // (2 x 1.40 + 2.60) - 20%
    await app.click('Complete dispense');
    await app.see('Dispensed · TX-');
    const [sale] = await p.rows('select total, discount_pct, allergy_status, patient_id from sales');
    expect({ ...sale, total: Number(sale.total), discount_pct: Number(sale.discount_pct) }).toEqual({ total: 4.32, discount_pct: 20, allergy_status: 'none', patient_id: null });
    expect((await p.stock('panadol'))['PCM-1102'][0]).toBe(208);
    await app.see('Basket is empty');
  });

  it('cannot be finished before the allergy question is answered', async () => {
    await app.open('assistant', 'rx/POS');
    await add('Panadol');
    await app.see('Answer the allergy question above to finish this sale.');
    expect(canComplete()).toBe(false);
    await app.click('Could not ask');
    await app.click('Complete dispense');
    await app.see('Dispensed');
    expect(await p.rows('select allergy_status from sales')).toEqual([{ allergy_status: 'not_asked' }]);
  });

  it('keeps the basket when the shelf does not have enough', async () => {
    await p.setBatches('panadol', [{ batch: 'A', expiry: month(6), shelf: 1 }]);
    await app.open('assistant', 'rx/POS');
    await add('Panadol');
    await app.click('+');
    await app.click('No known allergies');
    await app.click('Complete dispense');
    await app.see('Not dispensed');
    expect(app.text()).not.toContain('Basket is empty');
    expect(await p.count('sales')).toBe(0);
  });
});

describe('a red warning', () => {
  it('stops the sale until a pharmacist writes an answer, and the answer is saved', async () => {
    await app.open('pharmacist', 'rx/POS');
    await add('Brufen', 'Marevan');
    await app.click('No known allergies');
    await app.see(PAIR);
    expect(canComplete()).toBe(false);
    await app.click('Continue anyway');
    await app.see(QUESTION);
    expect(app.button('Save answer and continue').disabled).toBe(true);
    await app.write('[role=alert] textarea', 'Doctor lowered the dose');
    await app.click('Save answer and continue');
    await app.click('Complete dispense');
    await app.see('Dispensed');
    expect(await p.rows('select warning, outcome, answer, emergency from red_warnings')).toEqual([{ warning: PAIR, outcome: 'continued', answer: 'Doctor lowered the dose', emergency: false }]);
  });

  it('in an emergency the medicine goes first and the answer is asked for afterwards', async () => {
    await app.open('pharmacist', 'rx/POS');
    await add('Brufen', 'Marevan');
    await app.click('No known allergies');
    await app.click('Continue anyway');
    await app.click('Emergency, answer later');
    await app.click('Complete dispense');
    await app.see('Emergency answers missing');
    await app.write('textarea', 'Called the doctor after');
    await app.click('Save answer');
    await app.see('Answer saved in the QA history.');
    expect(await p.rows('select emergency, answer from red_warnings')).toEqual([{ emergency: true, answer: 'Called the doctor after' }]);
  });

  it('removing the drug clears it, and the removal is recorded', async () => {
    await app.open('assistant', 'rx/POS');
    await add('Brufen', 'Marevan');
    await app.click('No known allergies');
    await app.click('Remove Marevan');
    await app.click('Complete dispense');
    await app.see('Dispensed');
    expect(await p.rows('select outcome, warning from red_warnings')).toEqual([{ outcome: 'removed', warning: PAIR }]);
  });

  it('an assistant cannot continue, but can hold it for the pharmacist', async () => {
    await app.open('assistant', 'rx/POS');
    await add('Brufen', 'Marevan');
    await app.click('No known allergies');
    await app.see('Only the owner or a pharmacist can continue this sale.');
    expect(app.button('Continue anyway')).toBeUndefined();
    await app.click('Hold and check');
    await app.write('[role=alert] label:nth-of-type(1) input', 'Umm Ali');
    await app.write('[role=alert] label:nth-of-type(2) input', 'waiting for the doctor');
    await app.click('Hold and serve the next patient');
    await app.see('Sale on hold for Umm Ali');

    await app.open('pharmacist', 'rx/POS');
    await app.see('waiting for the doctor');
    await app.click('Open');
    await app.see(PAIR);
    await app.click('Continue anyway');
    await app.write('[role=alert] textarea', 'Doctor changed it to paracetamol later');
    await app.click('Save answer and continue');
    await app.click('Complete dispense');
    await app.see('Dispensed');
    await app.settled();
    expect(await p.count('held_sales')).toBe(0);
    expect(await p.count('sales')).toBe(1);
  });

  it('expired medicine has no way to continue, not even for the owner', async () => {
    await p.setBatches('panadol', [{ batch: 'OLD', expiry: month(-1), shelf: 5 }]);
    await app.open('owner', 'rx/POS');
    await add('Panadol');
    await app.click('No known allergies');
    await app.see(`Expired stock: Panadol (exp ${month(-1)})`);
    expect(app.button('Continue anyway')).toBeUndefined();
    expect(canComplete()).toBe(false);
  });

  it('an allergy in the profile warns without asking again', async () => {
    await app.open('pharmacist', 'rx/POS');
    await app.see('Patient T-PEN');
    await app.write('select', 'T-PEN');
    await add('Augmentin');
    await app.see('Allergy (Penicillins): Augmentin');
    expect(app.button('No known allergies')).toBeUndefined();
  });
});
