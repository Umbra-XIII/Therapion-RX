// Data-access layer (Phase 3). Each function maps a Supabase table to the SAME
// object shape the screens already use from app/src/data/*.js, so wiring this in
// (step 9) is a swap, not a rewrite:  e.g. `import { DRUGS } from '../data/drugs.js'`
// becomes `const drugs = await listDrugs()`.
//
// STATUS: auth/session + the drugs module are now wired live and consumed by the
// app (App.jsx, LoginScreen.jsx, lib/inventory.js, and the RX/Academy drug
// screens). Patients + audit helpers exist here but their screens still read the
// local data/*.js seeds; the remaining modules (sales, payroll, academy) follow
// the exact same pattern and get swapped in next, module by module.
import { requireSupabase } from './supabase.js';
import { stockFrom } from './batches.js';

// --- helpers ----------------------------------------------------------------
// Supabase returns { data, error }. Throw on error so callers can try/catch.
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// ============================================================================
// AUTH + SESSION  (replaces the demo 1..7 passwords)
// ============================================================================
export async function signIn(email, password) {
  const sb = requireSupabase();
  return unwrap(await sb.auth.signInWithPassword({ email, password }));
}

export async function signOut() {
  const sb = requireSupabase();
  const { error } = await sb.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const sb = requireSupabase();
  return unwrap(await sb.auth.getSession()).session;
}

export function onAuthChange(callback) {
  const sb = requireSupabase();
  return sb.auth.onAuthStateChange((_event, session) => callback(session));
}

// The signed-in user's staff record (own row only, by RLS). Drives the RX role.
export async function getMyStaff() {
  const sb = requireSupabase();
  // Owners and payroll roles can read every staff row, so ask for this user's own.
  const session = unwrap(await sb.auth.getSession()).session;
  if (!session) return null;
  return unwrap(await sb.from('staff').select('*').eq('user_id', session.user.id).maybeSingle());
}

// The signed-in user's Academy membership (own row only, by RLS). Drives the Academy role.
export async function getMyAcademyMember() {
  const sb = requireSupabase();
  return unwrap(await sb.from('academy_members').select('*').limit(1).maybeSingle());
}

// The editable module-access matrix (data/perms.js equivalent).
export async function getRolePermissions() {
  const sb = requireSupabase();
  const rows = unwrap(await sb.from('role_permissions').select('role, modules'));
  return Object.fromEntries(rows.map((r) => [r.role, r.modules])); // { owner: [...], ... }
}

// Owner-only: persist the matrix. Rows are seeded (one per role), so each role is
// an UPDATE; owner is all-access in code and is not written here. RLS enforces
// owner-only on the server regardless.
export async function saveRolePermissions(permsByRole) {
  const sb = requireSupabase();
  const roles = Object.keys(permsByRole).filter((r) => r !== 'owner');
  for (const role of roles) {
    const { error } = await sb.from('role_permissions').update({ modules: permsByRole[role] }).eq('role', role);
    if (error) throw error;
  }
}

// ============================================================================
// PHARMACY SETTINGS  (Settings + guided setup; migration 0016)
// ============================================================================
function mapPharmacySettings(row) {
  return {
    id: row.id,
    name: row.name,
    branchName: row.branch_name ?? 'Main Branch',
    licenseNumber: row.license_number ?? '',
    taxNumber: row.tax_number ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
    address: row.address ?? '',
    city: row.city ?? 'Amman',
    country: row.country ?? 'Jordan',
    region: row.region,
    language: row.language ?? 'en',
    currency: row.currency ?? 'JOD',
    timezone: row.timezone ?? 'Asia/Amman',
    dateFormat: row.date_format ?? 'DD/MM/YYYY',
    taxEnabled: row.tax_enabled ?? false,
    taxRate: Number(row.tax_rate) || 0,
    paymentMethods: row.payment_methods ?? ['Cash', 'Card'],
    cashierShiftsEnabled: row.cashier_shifts_enabled ?? true,
    deliveryEnabled: row.delivery_enabled ?? false,
    deliveryFee: Number(row.delivery_fee) || 0,
    warehouseName: row.warehouse_name ?? 'Main Warehouse',
    receiptHeader: row.receipt_header ?? row.name,
    receiptFooter: row.receipt_footer ?? 'Thank you for choosing our pharmacy.',
    receiptShowTax: row.receipt_show_tax ?? true,
    labelShowPrice: row.label_show_price ?? true,
    labelShowExpiry: row.label_show_expiry ?? true,
    fefoEnabled: row.fefo_enabled ?? true,
    expiryWarningDays: row.expiry_warning_days ?? 90,
    expiryCriticalDays: row.expiry_critical_days ?? 30,
    lowStockAlerts: row.low_stock_alerts ?? true,
    completedSteps: row.setup_completed_steps ?? [],
  };
}

export async function getPharmacySettings() {
  const sb = requireSupabase();
  const row = unwrap(await sb.from('pharmacies').select('*').limit(1).maybeSingle());
  if (!row) throw new Error('No pharmacy record is linked to this account.');
  return {
    settings: mapPharmacySettings(row),
    // `timezone` is introduced by 0016; absence means the UI should use its
    // honest device-draft fallback until the founder applies the migration.
    schemaReady: Object.prototype.hasOwnProperty.call(row, 'timezone'),
  };
}

export async function savePharmacySettings(settings) {
  const sb = requireSupabase();
  const row = unwrap(
    await sb.from('pharmacies').update({
      name: settings.name,
      branch_name: settings.branchName,
      license_number: settings.licenseNumber || null,
      tax_number: settings.taxNumber || null,
      phone: settings.phone || null,
      email: settings.email || null,
      address: settings.address || null,
      city: settings.city,
      country: settings.country,
      language: settings.language,
      currency: settings.currency,
      timezone: settings.timezone,
      date_format: settings.dateFormat,
      tax_enabled: settings.taxEnabled,
      tax_rate: settings.taxRate,
      payment_methods: settings.paymentMethods,
      cashier_shifts_enabled: settings.cashierShiftsEnabled,
      delivery_enabled: settings.deliveryEnabled,
      delivery_fee: settings.deliveryFee,
      warehouse_name: settings.warehouseName,
      receipt_header: settings.receiptHeader,
      receipt_footer: settings.receiptFooter,
      receipt_show_tax: settings.receiptShowTax,
      label_show_price: settings.labelShowPrice,
      label_show_expiry: settings.labelShowExpiry,
      fefo_enabled: settings.fefoEnabled,
      expiry_warning_days: settings.expiryWarningDays,
      expiry_critical_days: settings.expiryCriticalDays,
      low_stock_alerts: settings.lowStockAlerts,
      setup_completed_steps: settings.completedSteps,
    }).eq('id', settings.id).select().single()
  );
  return mapPharmacySettings(row);
}

// ============================================================================
// DRUGS  (data/drugs.js -> DRUGS). Maps snake_case columns back to the app shape.
// ============================================================================
function mapBatch(row) {
  return {
    id: row.id,
    batch: row.batch,
    expiry: row.expiry,
    shelfQty: row.shelf_qty,
    whQty: row.wh_qty,
    quarantined: row.quarantined_qty ?? 0,
    supplier: row.suppliers?.name ?? null,
    receivedAt: row.received_at ?? null,
  };
}

function mapDrug(row) {
  return {
    id: row.id,
    brand: row.brand,
    generic: row.generic,
    strength: row.strength,
    form: row.form,
    klass: row.klass,
    type: row.type,
    preg: row.preg,
    insured: row.insured,
    price: Number(row.price),
    cost: Number(row.cost),
    margin: row.margin,
    ...stockFrom(row.drug_batches ? row.drug_batches.map(mapBatch) : [{ ...mapBatch(row), id: null }]),
    min: row.min_qty,
    shelfLoc: row.shelf_loc,
    barcode: row.barcode,
    origin: row.origin,
    supplier: row.suppliers?.name ?? null,
    dosing: row.dosing,
    timing: row.timing,
    slots: row.slots ?? [],
    food: row.food,
    pregnancy: row.pregnancy,
    sideEffects: row.side_effects ?? [],
    interactions: (row.drug_interactions ?? []).map((i) => ({
      sev: i.severity,
      drug: i.partner_generic,
      text: i.note,
    })),
  };
}

export async function listDrugs() {
  const sb = requireSupabase();
  const fields = '*, suppliers(name), drug_interactions(severity, partner_generic, note)';
  const read = async (select) => unwrap(await sb.from('drugs').select(select).order('brand'));
  let rows;
  try {
    rows = await read(`${fields}, drug_batches(*, suppliers(name))`);
  } catch (e) {
    if (e?.code !== 'PGRST200') throw e;
    rows = await read(fields); // 0018 not applied yet: one batch per drug, kept on the drug itself
  }
  return rows.map(mapDrug);
}

// ---- stock-movement RPCs (server port of lib/inventory.js; atomic: update drugs
// + log stock_movements + write audit). Each returns { ok, ... } or { ok:false, msg }.
export async function dispatchStockRpc(drugId, qty, qaBy = null) {
  const sb = requireSupabase();
  return unwrap(await sb.rpc('dispatch_stock', { p_drug_id: drugId, p_qty: qty, p_qa_by: qaBy }));
}
export async function receiveStockRpc(drugId, qty, batch, expiry, passed = true) {
  const sb = requireSupabase();
  return unwrap(await sb.rpc('receive_stock', { p_drug_id: drugId, p_qty: qty, p_batch: batch, p_passed: passed, p_expiry: expiry }));
}
// batchId is null only before migration 0018, when a drug has one batch
export async function disposeStockRpc(drugId, batchId = null) {
  const sb = requireSupabase();
  return unwrap(await sb.rpc('dispose_stock', { p_drug_id: drugId, ...(batchId ? { p_batch_id: batchId } : {}) }));
}

// ============================================================================
// PATIENTS  (data/patients.js -> PATIENTS). Real persistence + Art. 17 erasure.
// ============================================================================
function mapPatient(row) {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    sex: row.sex,
    weightKg: row.weight_kg ?? undefined,
    phone: row.phone,
    tier: row.tier,
    points: row.points,
    insurance: row.insurance,
    pregnant: row.pregnant,
    trimester: row.trimester ?? undefined,
    allergies: row.allergies ?? [],
    // undefined until migration 0019 is applied: then the profile counts as asked, as before
    allergiesAsked: 'allergies_asked_at' in row ? row.allergies_asked_at != null : undefined,
    chronic: row.chronic ?? [],
    notes: row.notes ?? [],
    lastVisit: row.last_visit,
    meds: (row.patient_meds ?? []).map((m) => ({
      brand: m.brand,
      strength: m.strength,
      generic: m.generic,
      timing: m.timing,
    })),
  };
}

export async function listPatients() {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('patients').select('*, patient_meds(brand, strength, generic, timing)').order('name')
  );
  return rows.map(mapPatient);
}

export async function createPatient(p) {
  const sb = requireSupabase();
  const pharmacy = await currentPharmacyId(sb);
  const fields = {
    pharmacy_id: pharmacy,
    id: p.id,
    name: p.name,
    age: p.age,
    sex: p.sex,
    weight_kg: p.weightKg ?? null,
    phone: p.phone ?? null,
    tier: p.tier ?? null,
    points: p.points ?? 0,
    insurance: p.insurance ?? null,
    pregnant: !!p.pregnant,
    trimester: p.trimester ?? null,
    allergies: p.allergies ?? [],
    chronic: p.chronic ?? [],
    notes: p.notes ?? [],
    last_visit: p.lastVisit ?? null,
    privacy_notice_given: !!p.informed,
    privacy_notice_at: p.informed ? new Date().toISOString() : null,
  };
  const insert = async (row) => unwrap(await sb.from('patients').insert(row).select().single());
  try {
    return mapPatient(await insert({ ...fields, allergies_asked_at: p.allergiesAsked ? new Date().toISOString() : null }));
  } catch (e) {
    if (e?.code !== 'PGRST204') throw e; // 0019 not applied yet: there is no such column
    return mapPatient(await insert(fields));
  }
}

// Saves the list and that the person was asked; the server logs the change (migration 0019).
export async function setPatientAllergies(id, allergies) {
  return unwrap(await requireSupabase().rpc('set_patient_allergies', { p_patient_id: id, p_allergies: allergies }));
}

// Live patient count for the Dashboard "Total customers" KPI (HEAD count, no rows).
export async function countPatients() {
  const sb = requireSupabase();
  const { count, error } = await sb.from('patients').select('id', { count: 'exact', head: true });
  if (error) throw error;
  return count ?? 0;
}

// Live count for the header pregnancy chip (cheap HEAD request, no rows).
export async function countPregnantPatients() {
  const sb = requireSupabase();
  const { count, error } = await sb.from('patients').select('id', { count: 'exact', head: true }).eq('pregnant', true);
  if (error) throw error;
  return count ?? 0;
}

// Art. 17 erasure — deletes the row; patient_meds cascade in the DB.
export async function erasePatient(id) {
  const sb = requireSupabase();
  const { error } = await sb.from('patients').delete().eq('id', id);
  if (error) throw error;
}

async function currentPharmacyId(sb) {
  const staff = unwrap(await sb.from('staff').select('pharmacy_id').limit(1).maybeSingle());
  return staff?.pharmacy_id ?? null;
}

// ============================================================================
// SALES  (data/sales.js). A POS "complete dispense" runs atomically on the
// server via the complete_sale RPC (migration 0013): stock check + sale +
// lines + shelf decrement + stock movement + audit, all-or-nothing. Prices
// are read from `drugs` server-side, so the client's prices are never trusted.
// Returns { ok, sale_id, tx, total, ... } or { ok:false, msg }.
// ============================================================================
export async function completeSaleRpc({ tx, patientId = null, patientLabel = null, discountPct = 0, payment = null, items = [], override = false, alerts = null, answers = null, allergyStatus = null, allergies = null }) {
  const sb = requireSupabase();
  const args = {
    p_tx: tx,
    p_items: items, // [{ drug_id, qty }]
    p_patient_id: patientId,
    p_patient_label: patientLabel,
    p_discount_pct: discountPct,
    p_payment: payment,
    p_override: override,
    p_alerts: alerts,
  };
  try {
    return unwrap(await sb.rpc('complete_sale', { ...args, p_answers: answers, p_allergy_status: allergyStatus, p_allergies: allergies }));
  } catch (e) {
    if (!isMissingRpc(e)) throw e; // 0019 not applied yet: the older forms below
  }
  if (!override) return unwrap(await sb.rpc('complete_sale', args));
  try {
    return unwrap(await sb.rpc('complete_sale', { ...args, p_answers: answers }));
  } catch (e) {
    if (!isMissingRpc(e)) throw e;
    // 0017 not applied yet: the 0013 form takes one reason for the whole sale
    return unwrap(await sb.rpc('complete_sale', { ...args, p_reason: answersText(answers) }));
  }
}

const answersText = (answers) => Object.values(answers || {}).map((a) => a.answer || 'Emergency, no answer yet').join(' / ');

// Sends the arguments that 0019 added, and leaves them out on a database without it.
async function rpcWith(name, args, added) {
  const sb = requireSupabase();
  try { return unwrap(await sb.rpc(name, { ...args, ...added })); } catch (e) {
    if (!isMissingRpc(e)) throw e;
    return unwrap(await sb.rpc(name, args));
  }
}

// Red warnings and held sales (migration 0017). The reads return an empty list
// until the migration is applied.
async function rpcOrEmpty(call) {
  try { return unwrap(await call); } catch (e) {
    if (isMissingRpc(e) || e?.code === 'PGRST205' || e?.code === '42P01') return [];
    throw e;
  }
}

export async function listHeldSales() {
  const rows = await rpcOrEmpty(requireSupabase().from('held_sales').select('*').order('created_at', { ascending: true }));
  return rows.map((r) => ({
    id: r.id, patientId: r.patient_id, label: r.label, items: r.items || [], discount: Number(r.discount_pct) || 0,
    warnings: r.warnings || [], nextStep: r.next_step, heldBy: r.held_by, at: r.created_at,
    allergyStatus: r.allergy_status ?? null, allergies: r.allergies || [],
  }));
}

export async function holdSale({ id = null, patientId = null, label = null, nextStep = null, discountPct = 0, seconds = null, items, allergyStatus = null, allergies = null }) {
  return rpcWith('hold_sale', {
    p_items: items, p_patient_id: patientId, p_label: label, p_next_step: nextStep,
    p_discount_pct: discountPct, p_seconds: seconds, p_id: id,
  }, { p_allergy_status: allergyStatus, p_allergies: allergies });
}

export async function closeHeldSale(id, cancelled = false) {
  return unwrap(await requireSupabase().rpc('close_held_sale', { p_id: id, p_cancelled: cancelled }));
}

export async function recordRedRemoval({ items, drugId, patientId = null, seconds = null, allergies = null }) {
  return rpcWith('record_red_removal', {
    p_items: items, p_drug_id: drugId, p_patient_id: patientId, p_seconds: seconds,
  }, { p_allergies: allergies });
}

export async function listAnswersDue() {
  const rows = await rpcOrEmpty(requireSupabase().rpc('red_answers_due'));
  return rows.map((r) => ({ id: r.id, tx: r.tx_no, warning: r.warning, effect: r.effect, staff: r.staff_name, patient: r.patient_name, at: r.created_at }));
}

export async function answerRedWarning(id, answer) {
  return unwrap(await requireSupabase().rpc('answer_red_warning', { p_id: id, p_answer: answer }));
}

export async function listRedWarnings(limit = 200) {
  const rows = await rpcOrEmpty(requireSupabase().from('red_warnings').select('*, patients ( name )').order('created_at', { ascending: false }).limit(limit));
  return rows.map((r) => ({
    id: r.id, tx: r.tx_no, patient: r.patients?.name || null, staff: r.staff_name, kind: r.kind,
    warning: r.warning, effect: r.effect, outcome: r.outcome, emergency: r.emergency, answer: r.answer,
    answeredBy: r.answered_by, answeredAt: r.answered_at, seconds: r.seconds, at: r.created_at,
  }));
}

// True when an RPC failed because its migration hasn't been applied yet
// (PostgREST "Could not find the function ..." — code PGRST202).
export function isMissingRpc(e) {
  return e?.code === 'PGRST202' || /could not find the function/i.test(e?.message || '');
}

// Legacy non-atomic path (pre-0013): inserts the sale + lines only — shelf
// stock is NOT decremented. Kept as the POS fallback until 0013 is applied.
export async function createSale({ tx, patientId = null, status = 'Completed', discountPct = 0, subtotal = 0, total = 0, profit = 0, payment = null, items = [] }) {
  const sb = requireSupabase();
  const staff = unwrap(await sb.from('staff').select('id, pharmacy_id').limit(1).maybeSingle());
  const pharmacy = staff?.pharmacy_id ?? null;
  const sale = unwrap(
    await sb.from('sales').insert({
      pharmacy_id: pharmacy, tx_no: tx, patient_id: patientId, staff_id: staff?.id ?? null,
      status, discount_pct: discountPct, subtotal, total, profit, payment,
    }).select().single()
  );
  if (items.length) {
    const rows = items.map((it) => ({
      pharmacy_id: pharmacy, sale_id: sale.id, drug_id: it.drugId,
      qty: it.qty, unit_price: it.unitPrice, line_total: it.lineTotal,
    }));
    const { error } = await sb.from('sale_items').insert(rows);
    if (error) throw error;
  }
  return sale;
}

// Daily revenue aggregate (v_sales_daily view). Most-recent `days` rows.
export async function listSalesDaily(days = 14) {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('v_sales_daily').select('day, revenue, transactions').order('day', { ascending: false }).limit(days)
  );
  return rows.map((r) => ({ day: r.day, revenue: Number(r.revenue) || 0, transactions: r.transactions }));
}

// Top sellers by units (v_top_sellers view).
export async function listTopSellers(limit = 6) {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('v_top_sellers').select('brand, units').order('units', { ascending: false }).limit(limit)
  );
  return rows.map((r) => ({ name: r.brand, units: Number(r.units) }));
}

export async function listSales(limit = 50) {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('sales')
      .select('tx_no, status, subtotal, total, profit, discount_pct, payment, created_at, patient_id, patients(name), sale_items(drug_id, qty)')
      .order('created_at', { ascending: false })
      .limit(limit)
  );
  return rows.map((s) => ({
    tx: s.tx_no,
    status: s.status,
    createdAt: s.created_at,
    subtotal: Number(s.subtotal),
    total: Number(s.total),
    profit: Number(s.profit),
    pay: s.payment || '—',
    patient: s.patients?.name || (s.patient_id || 'Walk-in'),
    items: new Set((s.sale_items || []).map((i) => i.drug_id)).size, // drugs in the basket (one drug can come from two batches)
    units: (s.sale_items || []).reduce((n, i) => n + (i.qty || 0), 0), // units dispensed
  }));
}

// ============================================================================
// CRM  (data/crm.js -> CAMPAIGNS). Read the active AI-outreach campaigns.
// ============================================================================
export async function listCampaigns() {
  const sb = requireSupabase();
  return unwrap(await sb.from('campaigns').select('title, detail, color').eq('active', true).order('created_at'));
}

// ============================================================================
// PAYROLL  (data/payroll.js -> EMPLOYEES). The current register lives on `staff`;
// each "Run payroll" is captured durably in payroll_runs + payroll_lines.
// ============================================================================
export async function listStaff() {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('staff')
      .select('id, full_name, role, employment_role, base_salary, allowance, deductions, attendance_pct, pay_status, active')
      .order('full_name')
  );
  return rows.map((s) => ({
    id: s.id,
    name: s.full_name,
    role: s.employment_role || s.role,
    base: Number(s.base_salary),
    allowance: Number(s.allowance),
    deductions: Number(s.deductions),
    attendance: s.attendance_pct,
    status: s.pay_status,
    active: s.active,
  }));
}

export async function payStaff(staffId) {
  const sb = requireSupabase();
  const { error } = await sb.from('staff').update({ pay_status: 'Paid' }).eq('id', staffId);
  if (error) throw error;
}

// Record a payroll run (durable) and flip the current register to Paid.
export async function runPayroll(period, paidStaff) {
  const sb = requireSupabase();
  const me = unwrap(await sb.from('staff').select('id, pharmacy_id').limit(1).maybeSingle());
  const pharmacy = me?.pharmacy_id ?? null;
  const totalNet = paidStaff.reduce((n, s) => n + s.net, 0);
  const run = unwrap(
    await sb.from('payroll_runs').insert({
      pharmacy_id: pharmacy, period, run_by: me?.id ?? null, total_net: totalNet, staff_count: paidStaff.length,
    }).select().single()
  );
  if (paidStaff.length) {
    const lines = paidStaff.map((s) => ({
      pharmacy_id: pharmacy, run_id: run.id, staff_id: s.id, staff_name: s.name,
      base: s.base, allowance: s.allowance, deductions: s.deductions, net: s.net, status: 'Paid',
    }));
    const { error } = await sb.from('payroll_lines').insert(lines);
    if (error) throw error;
  }
  // flip the current register (staff is owner-write; best-effort so a recorded run isn't lost)
  for (const s of paidStaff) {
    const { error } = await sb.from('staff').update({ pay_status: 'Paid' }).eq('id', s.id);
    if (error) console.error('payroll: staff status update failed', error);
  }
  return run;
}

// ============================================================================
// ACADEMY  (lib/cases.js -> teaching_cases). Academy-member access by RLS.
// ============================================================================
function mapCase(row) {
  return {
    id: row.id,
    title: row.title,
    domains: row.domains ?? [],
    difficulty: row.difficulty,
    outcome: row.outcome,
    score: row.score,
    fav: row.favourite,
    body: row.body ?? null,
    when: row.created_at ? new Date(row.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '',
  };
}

export async function listCases() {
  const sb = requireSupabase();
  const rows = unwrap(await sb.from('teaching_cases').select('*').order('created_at', { ascending: false }));
  return rows.map(mapCase);
}

export async function createCase(c) {
  const sb = requireSupabase();
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue) throw ue;
  const row = unwrap(
    await sb.from('teaching_cases').insert({
      author_id: u?.user?.id ?? null, // required for students by RLS (author_id = auth.uid())
      title: c.title,
      domains: c.domains ?? [],
      difficulty: c.difficulty ?? 'Medium',
      outcome: c.outcome ?? 'New',
      score: c.score ?? null,
      body: c.body ?? null,
    }).select().single()
  );
  return mapCase(row);
}

// ---- Exams. Academics author papers+questions (answer key stored server-side);
// students read questions through the answer-free view and submit via the RPC
// (server-side scoring keeps the key from ever reaching the browser). ----
export async function createExamPaper({ kind = 'MCQ', domain = null, difficulty = null, questions = [] }) {
  const sb = requireSupabase();
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue) throw ue;
  const paper = unwrap(
    await sb.from('exam_papers').insert({
      author_id: u?.user?.id ?? null, kind, domain, difficulty, assigned: true,
    }).select().single()
  );
  if (questions.length) {
    const rows = questions.map((q, i) => ({
      paper_id: paper.id, position: i, prompt: q.q, options: q.opts, answer_idx: q.answer,
    }));
    const { error } = await sb.from('exam_questions').insert(rows);
    if (error) throw error;
  }
  return paper;
}

export async function listExamPapers() {
  const sb = requireSupabase();
  return unwrap(
    await sb.from('exam_papers').select('id, kind, domain, difficulty, created_at')
      .eq('assigned', true).order('created_at', { ascending: false })
  );
}

// Answer-free questions for taking the exam (exam_questions_public view).
export async function getExamQuestions(paperId) {
  const sb = requireSupabase();
  const rows = unwrap(
    await sb.from('exam_questions_public').select('id, position, prompt, options')
      .eq('paper_id', paperId).order('position')
  );
  return rows.map((r) => ({ id: r.id, position: r.position, q: r.prompt, opts: r.options ?? [] }));
}

// Server-side scoring: returns { score, total, correct: [bool] } — never the key.
export async function submitExam(paperId, answers) {
  const sb = requireSupabase();
  return unwrap(await sb.rpc('submit_exam', { p_paper_id: paperId, p_answers: answers }));
}

// ============================================================================
// AUDIT  (lib/audit.js -> recordAudit / getAudit). Append-only on the server.
// ============================================================================
export async function recordAudit({ act, risk = 'ok', detail = null, entity = null }) {
  const sb = requireSupabase();
  // One round-trip for the actor: the DB snapshots actor_name so it survives
  // later staff edits, and the hash-chain trigger seals the row on insert.
  const staff = unwrap(await sb.from('staff').select('id, full_name, pharmacy_id').limit(1).maybeSingle());
  return unwrap(
    await sb
      .from('audit_log')
      .insert({
        pharmacy_id: staff?.pharmacy_id ?? null,
        actor_id: staff?.id ?? null,
        actor_name: staff?.full_name ?? null,
        action: act,
        risk,
        detail,
        entity,
      })
      .select()
      .single()
  );
}

export async function listAudit(limit = 100) {
  const sb = requireSupabase();
  return unwrap(await sb.from('audit_log').select('*').order('seq', { ascending: false }).limit(limit));
}
