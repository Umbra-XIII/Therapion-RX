// Runs the real screens against the test pharmacy: a click goes through the screen and
// lib/db.js to the real database rules, the way it does for a signed-in person.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, vi } from 'vitest';
import { USERS, testPharmacy } from '../db/pharmacy.js';

const state = vi.hoisted(() => ({ client: null }));
vi.mock('../../src/lib/supabase.js', () => ({ isSupabaseConfigured: true, supabase: null, requireSupabase: () => state.client }));

// The reads that join tables, as Supabase answers them.
const many = (sql) => `(select coalesce(json_agg(x), '[]') from (${sql}) x)`;
const supplier = (id) => `(select json_build_object('name', s.name) from suppliers s where s.id = ${id})`;
const JOINED = {
  drugs: `select t.*, ${supplier('t.supplier_id')} as suppliers,
    ${many('select severity, partner_generic, note from drug_interactions i where i.pharmacy_id = t.pharmacy_id and i.drug_id = t.id')} as drug_interactions,
    ${many(`select b.*, ${supplier('b.supplier_id')} as suppliers from drug_batches b where b.pharmacy_id = t.pharmacy_id and b.drug_id = t.id`)} as drug_batches from drugs t`,
  patients: `select t.*, ${many('select brand, strength, generic, timing from patient_meds m where m.pharmacy_id = t.pharmacy_id and m.patient_id = t.id')} as patient_meds from patients t`,
  sales: `select t.*, (select json_build_object('name', p.name) from patients p where p.pharmacy_id = t.pharmacy_id and p.id = t.patient_id) as patients,
    ${many('select drug_id, qty from sale_items i where i.sale_id = t.id')} as sale_items from sales t`,
  red_warnings: 'select t.*, (select json_build_object(\'name\', p.name) from patients p where p.pharmacy_id = t.pharmacy_id and p.id = t.patient_id) as patients from red_warnings t',
};

// The small part of the Supabase client that lib/db.js uses, on top of the test database.
function clientFor(p, user) {
  const waiting = new Set();
  let closed = false;
  const answer = (work) => {
    if (closed) return new Promise(() => {}); // the screen is gone: nobody waits for this
    const mine = work().then((data) => ({ data, error: null }), (error) => ({ data: null, error: { message: error.message, code: error.code } }));
    waiting.add(mine);
    mine.then(() => waiting.delete(mine));
    return mine;
  };
  const settled = async () => { while (waiting.size) await Promise.all(waiting); };
  const from = (table) => {
    const q = { where: [], values: [], order: '', limit: '', verb: 'select', one: false, count: false };
    const put = (v) => { q.values.push(v); return `$${q.values.length}`; };
    const run = async () => {
      const where = q.where.length ? ` where ${q.where.join(' and ')}` : '';
      const fields = Object.entries(q.row || {});
      const list = [].concat(q.row || []);
      let sql = `select to_jsonb(t) as row from (${JOINED[table] || `select * from ${table}`}) t${where}${q.order}${q.limit}`;
      if (q.verb === 'insert') sql = `insert into ${table} (${Object.keys(list[0])}) values ${list.map((r) => `(${Object.values(r).map(put)})`)} returning to_jsonb(${table}) as row`;
      if (q.verb === 'update') sql = `update ${table} t set ${fields.map(([k, v]) => `${k} = ${put(v)}`)}${where} returning to_jsonb(t) as row`;
      if (q.verb === 'delete') sql = `delete from ${table} t${where} returning to_jsonb(t) as row`;
      const rows = (await p.as(user, sql, q.values)).map((r) => r.row);
      return q.one ? rows[0] ?? null : rows;
    };
    const api = {
      select: (_, options) => { q.count = options?.count === 'exact'; return api; },
      insert: (row) => { q.verb = 'insert'; q.row = row; return api; },
      update: (row) => { q.verb = 'update'; q.row = row; return api; },
      delete: () => { q.verb = 'delete'; return api; },
      eq: (key, value) => { q.where.push(`t.${key} = ${put(value)}`); return api; },
      order: (key, { ascending = true } = {}) => { q.order = ` order by t.${key} ${ascending ? 'asc' : 'desc'}`; return api; },
      limit: (n) => { q.limit = ` limit ${Number(n)}`; return api; },
      single: () => { q.one = true; return api; },
      maybeSingle: () => { q.one = true; return api; },
      then: (ok, bad) => answer(run).then((r) => (q.count ? { ...r, count: r.data?.length } : r)).then(ok, bad),
    };
    return api;
  };
  const auth = { getUser: async () => ({ data: { user: { id: USERS[user] } }, error: null }) };
  return { from, auth, rpc: (fn, args) => answer(() => p.call(user, fn, args)), settled, close: () => { closed = true; return settled(); } };
}

const SCREENS = import.meta.glob('../../src/screens/**/*.jsx'); // loaded later, so that they get the test database

export function testApp() {
  const p = testPharmacy();
  let root = null;
  const close = async () => {
    root?.unmount();
    await state.client?.close();
    document.body.innerHTML = '';
  };
  afterEach(close);

  // open('pharmacist', 'rx/POS'): signs in and shows one screen
  async function open(user, screen, props = {}) {
    await close();
    const { default: Screen } = await SCREENS[`../../src/screens/${screen}.jsx`]();
    state.client = clientFor(p, user);
    const box = document.body.appendChild(document.createElement('div'));
    root = createRoot(box);
    root.render(createElement(Screen, { session: { app: 'rx', role: user.replace(/\d$/, ''), name: `Test ${user}`, label: user }, ...props }));
  }
  const text = () => document.body.textContent;
  const see = (what) => vi.waitFor(() => expect(text()).toContain(what), { timeout: 4000 });
  const button = (name) => [...document.querySelectorAll('button, .clk')].find((b) => b.textContent.trim().startsWith(name));
  const click = async (name) => { const b = await vi.waitFor(() => { const x = button(name); expect(x, `button "${name}"`).toBeTruthy(); expect(x.disabled, `"${name}" is disabled`).toBeFalsy(); return x; }, { timeout: 4000 }); b.click(); };
  const write = async (selector, value) => {
    const el = await vi.waitFor(() => { const x = document.querySelector(selector); expect(x, selector).toBeTruthy(); return x; });
    const kind = { TEXTAREA: HTMLTextAreaElement, SELECT: HTMLSelectElement }[el.tagName] || HTMLInputElement;
    Object.getOwnPropertyDescriptor(kind.prototype, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  };
  return { p, open, close, see, text, button, click, write, settled: () => state.client.settled() };
}
