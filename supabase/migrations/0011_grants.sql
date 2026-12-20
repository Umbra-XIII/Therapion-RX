-- ============================================================================
-- Migration 0011: API role grants
-- ----------------------------------------------------------------------------
-- Postgres has TWO access layers: a table-level GRANT (may this role touch the
-- table at all?) and Row-Level Security (which rows may it see?). The earlier
-- migrations set up RLS but relied on Supabase to auto-grant table access to the
-- API roles — which does not reliably happen for tables created via raw SQL.
-- So we grant explicitly here.
--
-- Security is UNCHANGED: every table still has RLS, which filters rows for the
-- `authenticated` role. `anon` (logged-out) gets no table access — the app
-- requires a login, and RLS would return nothing anyway.
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Table/sequence/function access for signed-in users. RLS still gates the rows;
-- the append-only logs (audit_log, stock_movements) still block UPDATE/DELETE via
-- their RLS policies + triggers even though DELETE is granted at the table level.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Make future objects auto-granted too, so later migrations don't re-hit this.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;

-- Keep the answer-free exam view sealed off from anonymous users (the broad
-- grant above only touches `authenticated`, but re-assert the revoke for safety).
revoke all on public.exam_questions_public from anon;
