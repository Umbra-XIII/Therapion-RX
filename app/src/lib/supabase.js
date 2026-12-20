// Supabase client (Phase 3). Reads the project URL + anon key from Vite env vars
// (app/.env — see .env.example). The anon key is safe in the browser because
// Row-Level Security protects every table on the server.
//
// This is now live: auth and the drugs module read through it (via lib/db.js).
// With no .env configured, `supabase` is null and `isSupabaseConfigured` is
// false, and requireSupabase() throws a friendly setup error.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

// Throw a clear, friendly error if a query runs before .env is set up.
export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Copy app/.env.example to app/.env and add ' +
        'VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (Phase 3, step 8).'
    );
  }
  return supabase;
}
