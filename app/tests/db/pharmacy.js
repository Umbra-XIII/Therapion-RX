// A real PostgreSQL database in memory (PGlite), built from the migrations in
// supabase/migrations and the seed file, for the database tests. Nothing here
// connects to the live project: no network, no keys.
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

// Vitest runs from app/
const SUPABASE = '../supabase/';
const read = (path) => readFileSync(SUPABASE + path, 'utf8');

// the parts of a Supabase project that the migrations expect to find
const SUPABASE_PARTS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create schema extensions; create extension pgcrypto with schema extensions;
  grant usage on schema auth, extensions to anon, authenticated;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;`;

export const PHARMACY = '11111111-1111-1111-1111-111111111111';
export const OTHER = '22222222-2222-2222-2222-222222222222';
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

// one signed-in person per role, a second pharmacist, one who left, the owner of
// another pharmacy, and three people in the Academy
export const USERS = {
  owner: id(1), pharmacist: id(2), pharmacist2: id(3), assistant: id(4), accountant: id(5),
  storekeeper: id(6), delivery: id(7), auditor: id(8), left: id(9), otherOwner: id(10),
  academic: id(20), student: id(21), student2: id(22),
};
const roleOf = (name) => name.replace(/\d$/, '');

// months from now as YYYY-MM, in the pharmacy's time zone, so no test depends on today's date
export function month(offset) {
  const [y, m] = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Amman' }).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7);
}

async function openPharmacy() {
  const db = new PGlite({ extensions: { pgcrypto } });
  const query = async (sql, params) => (await db.query(sql, params)).rows;
  // one thing at a time: a screen can still be loading while the test asks something else
  let queue = Promise.resolve();
  const inTurn = (work) => { const mine = queue.then(work); queue = mine.catch(() => {}); return mine; };
  const rows = (sql, params) => inTurn(() => query(sql, params));

  await db.exec(SUPABASE_PARTS);
  for (const f of readdirSync(`${SUPABASE}migrations`).filter((x) => x.endsWith('.sql')).sort()) {
    try { await db.exec(read(`migrations/${f}`)); } catch (e) { throw new Error(`migration ${f}: ${e.message}`, { cause: e }); }
  }
  await db.exec(read('seed.sql'));

  await rows('insert into pharmacies (id, name, receipt_header) values ($1, $2, $2)', [OTHER, 'Other Pharmacy']);
  for (const [name, uid] of Object.entries(USERS)) await rows('insert into auth.users (id, email) values ($1, $2)', [uid, `${name}@example.test`]);
  for (const name of Object.keys(USERS)) {
    if (/academic|student/.test(name)) {
      await rows('insert into academy_members (user_id, full_name, role) values ($1, $2, $3)', [USERS[name], `Test ${name}`, roleOf(name)]);
    } else {
      const role = { left: 'pharmacist', otherOwner: 'owner' }[name] || roleOf(name);
      await rows('insert into staff (pharmacy_id, user_id, full_name, role, active) values ($1, $2, $3, $4, $5)',
        [name === 'otherOwner' ? OTHER : PHARMACY, USERS[name], `Test ${name}`, role, name !== 'left']);
    }
  }

  // every seeded batch is in date for two more years, whatever day the tests run
  await rows('update drug_batches set expiry = $1', [month(24)]);
  const patient = (pharmacy, pid, allergies, asked, pregnant = false) => rows(
    'insert into patients (pharmacy_id, id, name, pregnant, allergies, allergies_asked_at) values ($1, $2, $3, $4, $5, $6)',
    [pharmacy, pid, `Patient ${pid}`, pregnant, allergies, asked ? new Date() : null]);
  await patient(PHARMACY, 'T-PLAIN', [], true);
  await patient(PHARMACY, 'T-PREG', [], true, true);
  await patient(PHARMACY, 'T-PEN', ['Penicillins'], true);
  await patient(PHARMACY, 'T-WARF', [], true);
  await patient(PHARMACY, 'T-NEW', [], false);
  await patient(OTHER, 'O-1', ['Penicillins'], true);
  await rows("insert into patient_meds (pharmacy_id, patient_id, brand, generic) values ($1, 'T-WARF', 'Marevan', 'Warfarin')", [PHARMACY]);

  // Runs one statement as a signed-in person, with the role and claims Supabase sets for the app.
  // `null` is a visitor who is not signed in. A refusal leaves the test's transaction usable.
  const as = (user, sql, params = []) => inTurn(async () => {
    await db.exec('savepoint one_call');
    try {
      await db.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: USERS[user] }) : '{}']);
      await db.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
      const found = await query(sql, params);
      await db.exec('reset role; release savepoint one_call');
      return found;
    } catch (e) {
      await db.exec('rollback to savepoint one_call; reset role');
      throw e;
    }
  });

  // Calls a database function by argument name, as lib/db.js does.
  async function call(user, fn, args = {}) {
    const names = Object.keys(args);
    const isJson = (n) => n === 'p_items' || (n === 'p_answers' && fn !== 'submit_exam');
    const list = names.map((n, i) => `${n} => $${i + 1}${isJson(n) ? '::text::jsonb' : ''}`).join(', ');
    const values = names.map((n) => (isJson(n) && args[n] ? JSON.stringify(args[n]) : args[n]));
    const [row] = await as(user, `select ${fn}(${list}) as result`, values);
    return row.result;
  }

  let n = 0;
  const items = (basket) => Object.entries(basket).map(([drug_id, qty]) => ({ drug_id, qty }));
  // sell('assistant', { panadol: 2 }): a walk-in without allergies unless `args` says otherwise
  const sell = (user, basket, args = {}) => call(user, 'complete_sale', {
    p_tx: `TX-T${++n}`, p_items: items(basket),
    ...('p_patient_id' in args || 'p_allergy_status' in args ? {} : { p_allergy_status: 'none' }),
    ...args,
  });

  // replaces the batches of one drug: [{ batch, expiry, shelf, wh, quarantined }]
  async function setBatches(drug, list) {
    await rows('delete from drug_batches where drug_id = $1', [drug]);
    for (const b of list) {
      await rows('insert into drug_batches (pharmacy_id, drug_id, batch, expiry, shelf_qty, wh_qty, quarantined_qty) values ($1, $2, $3, $4, $5, $6, $7)',
        [PHARMACY, drug, b.batch, b.expiry, b.shelf || 0, b.wh || 0, b.quarantined || 0]);
    }
  }
  // { BATCH: [shelf, warehouse, quarantine] }
  const stock = async (drug) => Object.fromEntries(
    (await rows('select batch, shelf_qty, wh_qty, quarantined_qty from drug_batches where drug_id = $1 order by batch', [drug]))
      .map((b) => [b.batch, [b.shelf_qty, b.wh_qty, b.quarantined_qty]]));
  const count = async (table) => Number((await rows(`select count(*) as n from ${table}`))[0].n);

  return { db, rows, as, begin: () => inTurn(() => db.exec('begin')), undo: () => inTurn(() => db.exec('rollback')), call, sell, items, setBatches, stock, count };
}

// Opens the pharmacy once per file. Every test runs in its own transaction, which is undone
// at the end. The returned object fills up before the first test.
export function testPharmacy() {
  const p = {};
  beforeAll(async () => { Object.assign(p, await openPharmacy()); }, 60000);
  beforeEach(() => p.begin());
  afterEach(() => p.undo());
  return p;
}
