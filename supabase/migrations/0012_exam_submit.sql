-- ============================================================================
-- Migration 0012: submit_exam RPC  (Academy Exam Engine — zero-leak scoring)
-- ----------------------------------------------------------------------------
-- Students read questions through the answer-free `exam_questions_public` view
-- (0009), so the answer key (exam_questions.answer_idx) never reaches the client.
-- Scoring therefore has to happen on the server: this function reads the key
-- (as SECURITY DEFINER, bypassing the academic-only RLS on exam_questions),
-- grades the submitted answers, records the attempt, and returns ONLY the score,
-- the total, and a per-question correct/incorrect flag — never the correct option.
--
--   p_answers is 1:1 with the questions ordered by `position` (same order the
--   student sees them); use -1 (or any non-matching value) for "unanswered".
--
-- Call from the app:
--   supabase.rpc('submit_exam', { p_paper_id: '<uuid>', p_answers: [2,0,1,3,1] })
-- ============================================================================

create or replace function public.submit_exam(p_paper_id uuid, p_answers int[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  q     record;
  i     int := 0;
  sc    int := 0;
  corr  boolean[] := '{}';
  hit   boolean;
begin
  if public.auth_academy_role() is null then
    raise exception 'not authorized: Academy membership required';
  end if;

  for q in
    select answer_idx from public.exam_questions
     where paper_id = p_paper_id
     order by position
  loop
    i := i + 1;
    hit := (p_answers[i] is not null and p_answers[i] = q.answer_idx);
    if hit then sc := sc + 1; end if;
    corr := corr || hit;
  end loop;

  if i = 0 then
    raise exception 'no questions found for this paper';
  end if;

  insert into public.exam_attempts (paper_id, student_id, answers, score)
  values (p_paper_id, auth.uid(), p_answers, sc);

  return jsonb_build_object('score', sc, 'total', i, 'correct', corr);
end;
$$;

-- Signed-in users may call it; the body re-checks Academy membership. Never anon.
revoke all on function public.submit_exam(uuid, int[]) from anon;
grant execute on function public.submit_exam(uuid, int[]) to authenticated;
