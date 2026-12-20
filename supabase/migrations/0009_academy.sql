-- ============================================================================
-- Migration 0009: AI Academy  (data/academy.js, lib/cases.js)
-- ----------------------------------------------------------------------------
-- teaching_cases  <- Case Generator + Encyclopedia "Add teaching case" (thp_cases)
-- exam_papers     <- Exam Engine academic paper builder
-- exam_questions  <- MCQ_BANK (answer key kept academic-only — "zero leak")
-- exam_attempts   <- a student's submitted answers + score
--
-- Access is by Academy membership (not RX staff). Academics author/manage;
-- students see published content, save their own cases, and take exams.
-- ============================================================================

create table public.teaching_cases (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid references auth.users(id) on delete set null,
  title       text not null,
  domains     text[] not null default '{}',
  difficulty  text not null default 'Medium',
  outcome     text,
  score       int,
  favourite   boolean not null default false,
  body        jsonb,                             -- generated vignette (presentation/vitals/labs/task)
  created_at  timestamptz not null default now()
);
create index teaching_cases_author_idx on public.teaching_cases(author_id);

create table public.exam_papers (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid references auth.users(id) on delete set null,
  kind        text not null default 'MCQ',       -- 'MCQ' | 'OSCE'
  domain      text,
  difficulty  text,
  assigned    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.exam_questions (
  id          uuid primary key default gen_random_uuid(),
  paper_id    uuid not null references public.exam_papers(id) on delete cascade,
  position    int not null default 0,
  prompt      text not null,
  options     text[] not null default '{}',
  answer_idx  int not null                       -- the key — never exposed to students
);
create index exam_questions_paper_idx on public.exam_questions(paper_id);

create table public.exam_attempts (
  id          uuid primary key default gen_random_uuid(),
  paper_id    uuid not null references public.exam_papers(id) on delete cascade,
  student_id  uuid references auth.users(id) on delete set null,
  answers     int[] not null default '{}',
  score       int,
  submitted_at timestamptz not null default now()
);
create index exam_attempts_student_idx on public.exam_attempts(student_id);

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.teaching_cases enable row level security;
alter table public.exam_papers    enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts  enable row level security;

-- teaching_cases: any member reads; you manage your own; academics manage all.
create policy teaching_cases_select on public.teaching_cases for select
  using (public.auth_academy_role() is not null);
create policy teaching_cases_write on public.teaching_cases for all
  using (author_id = auth.uid() or public.auth_academy_role() = 'academic')
  with check (author_id = auth.uid() or public.auth_academy_role() = 'academic');

-- exam_papers: any member reads; only academics build/assign.
create policy exam_papers_select on public.exam_papers for select
  using (public.auth_academy_role() is not null);
create policy exam_papers_write on public.exam_papers for all
  using (public.auth_academy_role() = 'academic')
  with check (public.auth_academy_role() = 'academic');

-- exam_questions: the answer key is ACADEMIC-ONLY. Students read the questions
-- through the answer-free view below, so they can sit the exam without leaking
-- the key.
create policy exam_questions_academic on public.exam_questions for all
  using (public.auth_academy_role() = 'academic')
  with check (public.auth_academy_role() = 'academic');

-- exam_attempts: students read/insert their own; academics read all (grading).
create policy exam_attempts_select on public.exam_attempts for select
  using (student_id = auth.uid() or public.auth_academy_role() = 'academic');
create policy exam_attempts_insert on public.exam_attempts for insert
  with check (student_id = auth.uid() and public.auth_academy_role() is not null);

-- Answer-free question view for students (no answer_idx column). It runs with the
-- VIEW OWNER's rights (security_invoker = false) so it bypasses the academic-only
-- RLS on the base table -- but the WHERE clause re-gates it to Academy members, so
-- a non-member gets zero rows and the answer key (answer_idx) is never selectable.
create view public.exam_questions_public
  with (security_invoker = false) as
  select id, paper_id, position, prompt, options
  from public.exam_questions
  where public.auth_academy_role() is not null;

-- Views are granted to anon by default in Supabase's public schema; lock this one
-- down to signed-in users (the WHERE clause then narrows it to Academy members).
revoke all on public.exam_questions_public from anon;
grant select on public.exam_questions_public to authenticated;
