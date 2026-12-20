// Audit feed. Writes go to the live, append-only, SHA-256 hash-chained
// `audit_log` table (lib/db.js → recordAudit), so every dispense, override,
// stock move, payroll run and GDPR request is sealed into a tamper-evident
// chain (GDPR Art. 5(2) accountability). The DB derives the actor (who) from the
// signed-in staff, so callers no longer pass `who`; the richer POS fields
// (patient, items, total, tx, reason, alerts) are folded into a readable detail.
import { recordAudit as recordAuditDb } from './db.js';

function buildDetail(e) {
  if (e.detail) return e.detail;
  const parts = [];
  if (e.tx) parts.push(e.tx);
  if (e.patient) parts.push(e.patient);
  if (e.items != null) parts.push(`${e.items} item${e.items === 1 ? '' : 's'}`);
  if (e.total != null) parts.push(`JD ${Number(e.total).toFixed(2)}`);
  if (e.reason) parts.push(`reason: ${e.reason}`);
  if (e.alerts?.length) parts.push(`overrode: ${e.alerts.join('; ')}`);
  return parts.join(' · ') || null;
}

// Fire-and-forget: an audit write must never break the user action that triggered
// it, so failures are logged, not thrown. Returns the promise for callers that
// want to await the sealed row.
export function recordAudit(entry) {
  return recordAuditDb({
    act: entry.act,
    risk: entry.risk,
    detail: buildDetail(entry),
    entity: entry.tx || entry.entity || null,
  }).catch((e) => { console.error('recordAudit failed', e); return null; });
}
