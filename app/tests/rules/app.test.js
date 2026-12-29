// @vitest-environment jsdom
// Roles, the drug list, payroll, blocked browser storage, and the lock on the live database.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DRUGS } from '../../src/data/drugs.js';
import { netOf } from '../../src/data/payroll.js';
import { DEFAULT_PERMS, PERM_MODULES, allowedNav, canOverrideSafety, effectivePerms } from '../../src/data/perms.js';
import { lastSignins, recordSignin } from '../../src/lib/signins.js';
import { storageGet, storageRemove, storageSet } from '../../src/lib/storage.js';
import { isSupabaseConfigured, supabase } from '../../src/lib/supabase.js';

const ROLES = Object.keys(DEFAULT_PERMS);

it('the tests are not connected to the live database', () => expect([isSupabaseConfigured, supabase]).toEqual([false, null]));

describe('roles in the app', () => {
  it('only the owner and pharmacists can continue after a red warning', () => expect(ROLES.filter(canOverrideSafety)).toEqual(['owner', 'pharmacist']));
  it('the owner always has every module', () => expect(effectivePerms('owner', { owner: [] })).toEqual(PERM_MODULES.map((m) => m.key)));
  it('nobody else ever gets Roles & Access', () => {
    for (const role of ROLES.slice(1)) expect(effectivePerms(role, { [role]: ['pos', 'roles'] })).toEqual(['pos']);
  });
  it('an unknown role gets no module', () => expect(effectivePerms('visitor')).toEqual([]));
  it('Sourcing follows Inventory', () => {
    for (const role of ROLES) expect(allowedNav(role).has('sourcing'), role).toBe(allowedNav(role).has('inventory'));
  });
});

describe('the drug list', () => {
  it('has no double ids or barcodes', () => {
    for (const key of ['id', 'barcode']) expect(new Set(DRUGS.map((d) => d[key])).size).toBe(DRUGS.length);
  });
  it('every drug has a price above its cost, and what the safety checks need', () => {
    for (const d of DRUGS) {
      expect(d.price, d.brand).toBeGreaterThan(d.cost);
      for (const key of ['generic', 'klass', 'preg', 'pregnancy', 'food', 'dosing']) expect(d[key], `${d.brand} ${key}`).toBeTruthy();
    }
  });
  it('when one drug lists a major interaction, the other lists it too', () => {
    const missing = [];
    for (const a of DRUGS) {
      for (const i of a.interactions.filter((x) => x.sev === 'Major')) {
        const other = DRUGS.find((d) => d.generic === i.drug);
        if (other && !other.interactions.some((x) => x.sev === 'Major' && x.drug === a.generic)) missing.push(`${other.brand} does not list ${a.brand}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

it('net pay is base plus allowance minus deductions', () => expect(netOf({ base: 950, allowance: 150, deductions: 95 })).toBe(1005));

describe('browser storage', () => {
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
  it('keeps the last 20 sign-ins, newest first', () => {
    for (let i = 0; i < 25; i++) recordSignin({ app: 'rx', role: 'owner', name: `N${i}` });
    expect(lastSignins(50).map((s) => s.name)).toEqual(Array.from({ length: 20 }, (_, i) => `N${24 - i}`));
  });
  it('the app keeps working when the browser blocks storage', () => {
    for (const name of ['getItem', 'setItem', 'removeItem']) vi.spyOn(Storage.prototype, name).mockImplementation(() => { throw new Error('blocked'); });
    expect(() => { storageSet('a', '1'); storageRemove('a'); recordSignin({ name: 'x' }); }).not.toThrow();
    expect([storageGet('a'), lastSignins()]).toEqual([null, []]);
  });
});
