-- ============================================================================
-- Migration 0015: security hardening
-- ----------------------------------------------------------------------------
-- A security review (2026-07-02) confirmed the big picture is sound: RLS is
-- enabled on every table, the anon (logged-out) role has no table access, and
-- all writes are scoped by pharmacy + module. This migration closes the two
-- INTEGRITY holes that review found (both require a logged-in account — an
-- anonymous attacker can reach neither — but they matter for a product that
-- promises zero-leak exams and a tamper-evident audit log), plus a belt-and-
-- braces revoke.
--
-- Idempotent: safe to run more than once.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) exam_attempts: a student could forge a perfect score.
--    The table granted direct INSERT to `authenticated`, and the RLS check only
--    verified student_id = auth.uid() — so a student could skip the exam and
--    POST { score: 100 } straight to the table. Scoring must ONLY come from the
--    submit_exam RPC (0012), which reads the hidden key and computes the score
--    server-side. That RPC is SECURITY DEFINER, so it keeps working after we
--    take write access away from the client role.
-- ----------------------------------------------------------------------------
revoke insert, update, delete on public.exam_attempts from authenticated;
revoke insert, update, delete on public.exam_attempts from anon;

-- The insert policy is now unreachable from the client, but drop it so intent is
-- clear (only the definer RPC writes attempts). SELECT policy is unchanged:
-- students read their own attempts, academics read all.
drop policy if exists exam_attempts_insert on public.exam_attempts;

-- ----------------------------------------------------------------------------
-- 2) audit_log: a staffer could forge "who did it".
--    Any RX staff can insert audit rows (by design — every action is logged),
--    but nothing forced actor_id / actor_name to the real caller, so one person
--    could attribute an action to someone else. Stamp the actor from the
--    authenticated session on the way in; the client's values are ignored.
--    This runs BEFORE the hash-chain trigger (name sorts first: 'a' < 'l'), so
--    the sealed hash covers the *true* actor.
-- ----------------------------------------------------------------------------
create or replace function public.audit_stamp_actor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- force the actor to the signed-in staff member; forgery is impossible
  new.actor_id := public.auth_staff_id();
  new.actor_name := coalesce(
    (select full_name from public.staff where id = new.actor_id),
    new.actor_name  -- fall back to the supplied label only if no staff row resolves
  );
  return new;
end;
$$;

drop trigger if exists audit_actor_stamp on public.audit_log;
create trigger audit_actor_stamp
  before insert on public.audit_log
  for each row execute function public.audit_stamp_actor();

-- ----------------------------------------------------------------------------
-- 3) Belt-and-braces: guarantee the logged-out `anon` role can never read or
--    write application tables, even if a future migration forgets an explicit
--    grant. (0011 only ever granted to `authenticated`; this makes it certain.)
--    Auth/login is unaffected — that runs through GoTrue, not these grants.
-- ----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
