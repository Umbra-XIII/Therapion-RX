// Live stock store. The catalog (Supabase `drugs` with its `drug_batches`) holds
// the live shelf/WH quantities per batch; movements go through the server-side RPCs (dispatch/receive/dispose
// in lib/db.js) which update the batches, append to `stock_movements`, and write the
// audit entry ATOMICALLY. After a movement we refetch the catalog so every screen
// reading this store reflects the new quantities. Module-level store (persists
// across route changes within a session).
import { useSyncExternalStore } from 'react';
import {
  listDrugs,
  dispatchStockRpc,
  receiveStockRpc,
  disposeStockRpc,
  isMissingRpc,
} from './db.js';
import { TODAY_YM } from './batches.js';

let catalog = []; // fetched from Supabase on first subscribe (needs an authenticated session)
let loaded = false;
const listeners = new Set();
let snapshot = catalog;

function emit() { snapshot = catalog; listeners.forEach((l) => l()); }

// Fetched lazily (not at module load) because RLS requires a signed-in user;
// retried on the next subscribe if it fails (e.g. called before login).
function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  listDrugs()
    .then((rows) => { catalog = rows; emit(); })
    .catch((e) => { loaded = false; console.error('inventory: listDrugs failed', e); });
}

async function refetch() {
  catalog = await listDrugs();
  emit();
}

export function subscribe(l) { listeners.add(l); ensureLoaded(); return () => listeners.delete(l); }
export function getSnapshot() { return snapshot; }
export function useInventory() { return useSyncExternalStore(subscribe, getSnapshot, getSnapshot); }

// Manual refetch for screens with a Refresh action (e.g. the Dashboard).
export async function refreshInventory() {
  try { await refetch(); }
  catch (e) { console.error('inventory: refresh failed', e); }
}

// Wipe the store on sign-out so the next user/pharmacy starts clean and the
// catalog is refetched on their first subscribe.
export function resetInventory() {
  catalog = [];
  loaded = false;
  emit();
}

// ---- GDSP status helpers ----
export function monthsToExpiry(expiry) {
  const [y, m] = expiry.split('-').map(Number);
  const [ty, tm] = TODAY_YM.split('-').map(Number);
  return (y - ty) * 12 + (m - tm);
}
export function expiryStatus(expiry) {
  const mo = monthsToExpiry(expiry);
  if (mo < 0) return 'EXPIRED';
  if (mo <= 1) return '< 1 MONTH';
  if (mo <= 3) return '< 3 MONTHS';
  return 'OK';
}
export function stockStatus(item) {
  if (item.shelfQty <= 0) return 'OUT';
  if (item.shelfQty < item.min) return 'LOW';
  return 'OK';
}
// Every batch as its own line, earliest expiry first: [{ ...batch, drug }].
export function batchLines(inv) {
  return inv.flatMap((d) => d.batches.map((b) => ({ ...b, key: `${d.id}|${b.batch}`, drug: d })))
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
}
export function storageOf(item) {
  if (/controlled/i.test(item.shelfLoc)) return 'Controlled-adjacent · register';
  if (item.form === 'Inhaler') return 'Room 15–25°C · do not freeze';
  return 'Room 15–25°C · dry';
}

// ---- movements (atomic on the server, then refetch the catalog) ----
// Dispatch from warehouse to pharmacy shelf. Returns the RPC result {ok, moved, msg}.
export async function dispatchStock({ id, qty, qaBy }) {
  const r = await dispatchStockRpc(id, Math.floor(qty), qaBy ?? null);
  if (r?.ok) await refetch();
  return r || { ok: false, msg: 'Dispatch failed.' };
}

// Receive into warehouse after a GDSP inspection. Fail -> quarantine. A new batch
// number adds a new line under the drug. {ok, quarantined, new_batch}.
export async function receiveStock({ id, qty, batch, expiry, passed }) {
  let r;
  try {
    r = await receiveStockRpc(id, Math.floor(qty), batch, expiry, !!passed);
  } catch (e) {
    if (!isMissingRpc(e)) throw e;
    return { ok: false, msg: 'Receiving with an expiry date needs migration 0018. Nothing was saved.' };
  }
  if (r?.ok) await refetch();
  return r || { ok: false, msg: 'Receive failed.' };
}

// Write off one batch (GDSP documented disposal): all of it when it is expired,
// otherwise only what is in quarantine. {ok, removed}.
export async function disposeStock({ id, batchId }) {
  const r = await disposeStockRpc(id, batchId);
  if (r?.ok) await refetch();
  return r || { ok: false };
}
