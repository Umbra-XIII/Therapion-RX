// Who can see and do what. The database is the only real lock: the screens just follow it.
import { describe, expect, it } from 'vitest';
import { DEFAULT_PERMS, PERM_MODULES } from '../../src/data/perms.js';
import { OTHER, PHARMACY, USERS, testPharmacy } from './pharmacy.js';

const p = testPharmacy();
const ROLES = Object.keys(DEFAULT_PERMS);
const denied = /permission denied|row-level security|not authorized/;

describe('modules per role', () => {
  it.each(ROLES)('%s has the same modules in the app and in the database', async (role) => {
    const has = [];
    for (const { key } of PERM_MODULES) {
      const [r] = await p.as(role, 'select has_module($1::app_module) as yes', [key]);
      if (r.yes) has.push(key);
    }
    expect(has.sort()).toEqual([...DEFAULT_PERMS[role]].sort());
  });

  it('only the owner can change what a role may do', async () => {
    for (const role of ROLES.filter((r) => r !== 'owner')) {
      expect(await p.as(role, "update role_permissions set modules = '{pos,payroll}' where role = 'assistant' returning role")).toEqual([]);
    }
    expect(await p.as('owner', "update role_permissions set modules = '{pos}' where role = 'assistant' returning role")).toHaveLength(1);
    expect(await p.as('assistant', 'select id from patients')).toEqual([]);
  });

  it('roles & access stays with the owner, even if the saved table says otherwise', async () => {
    await p.rows("update role_permissions set modules = modules || '{roles}'::app_module[] where role = 'pharmacist'");
    expect(await p.as('pharmacist', "select has_module('roles') as yes")).toEqual([{ yes: false }]);
  });
});

describe('reading', () => {
  // table -> the module that opens it
  const TABLES = { patients: 'patients', patient_meds: 'patients', campaigns: 'patients', audit_log: 'audit', red_warnings: 'audit', held_sales: 'pos', payroll_runs: 'payroll' };
  const fill = async () => {
    await p.call('pharmacist', 'hold_sale', { p_items: p.items({ brufen: 1, marevan: 1 }), p_label: 'Someone' });
    await p.rows("insert into payroll_runs (pharmacy_id, period, total_net, staff_count) values ($1, '2026-01', 1, 1)", [PHARMACY]);
  };

  it.each(Object.entries(TABLES))('%s opens only with the %s module', async (table, module) => {
    await fill();
    for (const role of ROLES) {
      const [{ n }] = await p.as(role, `select count(*)::int as n from ${table}`);
      expect(n > 0, `${role} reads ${table}`).toBe(DEFAULT_PERMS[role].includes(module));
    }
  });

  it('salaries: only the owner and payroll see other people, everyone else sees only themselves', async () => {
    for (const role of ROLES) {
      const [{ n }] = await p.as(role, 'select count(distinct user_id)::int as n from staff');
      expect(n > 1, role).toBe(DEFAULT_PERMS[role].includes('payroll'));
    }
  });

  it('a visitor who is not signed in can read no table and run no action', async () => {
    const tables = await p.rows("select c.relname as name from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v')");
    expect(tables.length).toBeGreaterThan(20);
    for (const { name } of tables) await expect(p.as(null, `select * from ${name}`), name).rejects.toThrow(/permission denied/);
    const actions = await p.rows(`select oid::regprocedure::text as name from pg_proc
      where pronamespace = 'public'::regnamespace and proname = any($1) and has_function_privilege('anon', oid, 'execute')`,
    [['complete_sale', 'hold_sale', 'close_held_sale', 'record_red_removal', 'red_answers_due', 'answer_red_warning', 'set_patient_allergies', 'dispatch_stock', 'receive_stock', 'dispose_stock']]);
    expect(actions).toEqual([]);
  });

  it('every table has row level security switched on', async () => {
    expect(await p.rows("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toEqual([]);
  });

  it('someone who left the pharmacy loses access at once', async () => {
    expect(await p.as('left', 'select id from drugs')).toEqual([]);
    expect(await p.as('left', 'select id from patients')).toEqual([]);
    await expect(p.sell('left', { panadol: 1 })).rejects.toThrow(/not authorized/);
  });

  it('students and teachers of the Academy see nothing of the pharmacy', async () => {
    for (const user of ['academic', 'student']) {
      for (const table of ['patients', 'drugs', 'sales', 'staff', 'audit_log']) expect(await p.as(user, `select 1 from ${table}`), `${user} ${table}`).toEqual([]);
      await expect(p.sell(user, { panadol: 1 })).rejects.toThrow(/not authorized/);
    }
  });
});

describe('writing directly, without the app', () => {
  it.each([
    ['add a sale', `insert into sales (pharmacy_id, tx_no) values ('${PHARMACY}', 'X')`],
    ['change the shelf quantity', "update drugs set shelf_qty = 999 where id = 'panadol'"],
    ['change a batch', "update drug_batches set shelf_qty = 999 where drug_id = 'panadol'"],
    ['add a batch', `insert into drug_batches (pharmacy_id, drug_id, batch, expiry) values ('${PHARMACY}', 'panadol', 'Z', '2099-01')`],
    ['change a red warning', "update red_warnings set answer = 'x'"],
    ['delete a held sale', 'delete from held_sales'],
    ['read the safety check for any pharmacy', `select sale_red_warnings('${PHARMACY}', 'T-PEN', '[]'::jsonb)`],
  ])('nobody can %s, not even the owner', async (_, sql) => {
    await expect(p.as('owner', sql)).rejects.toThrow(denied);
  });

  it('only the owner can change a role or a salary', async () => {
    for (const role of ROLES.filter((r) => r !== 'owner')) {
      expect(await p.as(role, "update staff set role = 'owner', base_salary = 9999 returning id"), role).toEqual([]);
    }
  });
});

describe('two pharmacies', () => {
  it("the owner of another pharmacy cannot see this one's medicines, patients, sales or records", async () => {
    await p.sell('pharmacist', { panadol: 1 });
    for (const table of ['drugs', 'drug_batches', 'suppliers', 'patients', 'sales', 'sale_items', 'stock_movements', 'audit_log', 'red_warnings', 'v_sales_daily']) {
      const seen = table === 'patients' ? ['O-1'] : [];
      expect((await p.as('otherOwner', `select * from ${table}`)).map((r) => r.id), table).toEqual(seen);
    }
  });

  it("the owner of another pharmacy cannot sell, move or change this one's stock and patients", async () => {
    expect(await p.sell('otherOwner', { panadol: 1 })).toMatchObject({ ok: false, msg: 'Item not found: panadol' });
    expect(await p.call('otherOwner', 'dispatch_stock', { p_drug_id: 'panadol', p_qty: 1 })).toMatchObject({ ok: false });
    expect(await p.call('otherOwner', 'set_patient_allergies', { p_patient_id: 'T-PEN', p_allergies: [] })).toMatchObject({ ok: false });
    expect(await p.as('otherOwner', "update patients set name = 'x' where id = 'T-PEN' returning id")).toEqual([]);
  });

  // KNOWN PROBLEMS: `it.fails` passes while the problem exists and fails once it is
  // fixed; then change it to `it`. They matter as soon as a second pharmacy is added.
  it.fails("the owner of another pharmacy cannot read this one's staff and salaries", async () => {
    expect((await p.as('otherOwner', 'select pharmacy_id from staff')).every((r) => r.pharmacy_id === OTHER)).toBe(true);
  });
  it.fails("the owner of another pharmacy cannot change this one's staff", async () => {
    expect(await p.as('otherOwner', 'update staff set base_salary = 0 where user_id = $1 returning id', [USERS.pharmacist])).toEqual([]);
  });
  it.fails("the owner of another pharmacy cannot change this one's settings", async () => {
    expect(await p.as('otherOwner', "update pharmacies set name = 'x' where id = $1 returning id", [PHARMACY])).toEqual([]);
  });
});
