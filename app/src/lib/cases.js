// Teaching-case library. Live store is the Supabase `teaching_cases` table
// (lib/db.js), readable/writable by Academy members (RLS). Case Generator and the
// Encyclopedia "Add teaching case" feed it; My Cases reads it. The SEED_CASES are
// kept as an illustrative library so a fresh member isn't looking at a blank page.
import { SEED_CASES } from '../data/academy.js';
import { listCases, createCase } from './db.js';

export async function getCases() {
  try {
    const rows = await listCases();
    return [...rows, ...SEED_CASES];
  } catch (e) {
    console.error('getCases failed', e);
    return [...SEED_CASES];
  }
}

export async function addCase(c) {
  return createCase(c);
}
