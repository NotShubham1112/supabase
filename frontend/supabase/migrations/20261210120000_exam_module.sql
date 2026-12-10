-- Examination Dept module (additive). Uses existing public.departments.
create extension if not exists pgcrypto;

do $$ begin
  create type public.exam_student_status as enum ('active','inactive','left');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.exam_form_status as enum ('pending','approved');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.mark_status as enum ('draft','submitted','verified');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.result_status as enum ('P','F');
exception when duplicate_object then null; end $$;

create table if not exists public.exam_students (
  id uuid primary key default gen_random_uuid(),
  prn text not null unique,
  roll_no text not null,
  name text not null,
  email text,
  department_id uuid not null references public.departments(id) on delete restrict,
  admission_year int not null check (admission_year between 2000 and 2100),
  current_year int not null check (current_year between 1 and 4),
  current_semester int not null check (current_semester between 1 and 8),
  batch text not null,
  status public.exam_student_status not null default 'active',
  phone text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (department_id, roll_no)
);

create table if not exists public.exam_subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  department_id uuid not null references public.departments(id) on delete restrict,
  year int not null check (year between 1 and 4),
  semester int not null check (semester between 1 and 8),
  credits int not null default 0 check (credits >= 0),
  internal_max int not null default 30 check (internal_max >= 0),
  external_max int not null default 70 check (external_max >= 0),
  passing_total int not null default 40 check (passing_total >= 0),
  component_wise_pass boolean not null default false,
  min_internal int not null default 0 check (min_internal >= 0),
  min_external int not null default 0 check (min_external >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_selections (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.exam_students(id) on delete restrict,
  subject_id uuid not null references public.exam_subjects(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  academic_year text not null,
  created_at timestamptz not null default now(),
  unique (student_id, subject_id, semester, academic_year)
);

create table if not exists public.exam_forms (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.exam_students(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  academic_year text not null,
  form_status public.exam_form_status not null default 'pending',
  exam_seat_no text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, semester, academic_year)
);

create table if not exists public.exam_rooms (
  id uuid primary key default gen_random_uuid(),
  room_no text not null unique,
  capacity int not null check (capacity > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.seat_allotments (
  id uuid primary key default gen_random_uuid(),
  exam_form_id uuid not null references public.exam_forms(id) on delete cascade,
  room_id uuid not null references public.exam_rooms(id) on delete restrict,
  seat_no int not null check (seat_no > 0),
  exam_session text not null default 'default',
  created_at timestamptz not null default now(),
  unique (room_id, seat_no, exam_session),
  unique (exam_form_id, exam_session)
);

create table if not exists public.marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.exam_students(id) on delete restrict,
  subject_id uuid not null references public.exam_subjects(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  internal numeric(6,2) not null default 0 check (internal >= 0),
  external numeric(6,2) not null default 0 check (external >= 0),
  tw numeric(6,2) not null default 0 check (tw >= 0),
  entered_by uuid references public.profiles(id) on delete set null,
  status public.mark_status not null default 'draft',
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, semester)
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.exam_students(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  academic_year text not null,
  credits_attempted numeric(6,2) not null default 0,
  credits_earned numeric(6,2) not null default 0,
  sgpa numeric(5,2),
  result_status public.result_status not null,
  computed_at timestamptz not null default now(),
  unique (student_id, semester, academic_year)
);

create table if not exists public.result_subjects (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.results(id) on delete cascade,
  subject_id uuid not null references public.exam_subjects(id) on delete restrict,
  total numeric(6,2) not null default 0,
  grade text,
  credits_earned numeric(6,2) not null default 0,
  passed boolean not null default false,
  unique (result_id, subject_id)
);

create table if not exists public.promotion_log (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.exam_students(id) on delete restrict,
  from_year int not null check (from_year between 1 and 4),
  from_semester int not null check (from_semester between 1 and 8),
  to_year int not null check (to_year between 1 and 4),
  to_semester int not null check (to_semester between 1 and 8),
  academic_year text not null,
  promoted_by uuid references public.profiles(id) on delete set null,
  promoted_at timestamptz not null default now()
);

create index if not exists idx_exam_students_dept on public.exam_students(department_id);
create index if not exists idx_exam_students_year_sem on public.exam_students(current_year, current_semester);
create index if not exists idx_exam_subjects_dept_year_sem on public.exam_subjects(department_id, year, semester);
create index if not exists idx_course_sel_student on public.course_selections(student_id);
create index if not exists idx_exam_forms_student on public.exam_forms(student_id);
create index if not exists idx_marks_student on public.marks(student_id);
create index if not exists idx_marks_subject on public.marks(subject_id);
create index if not exists idx_results_student on public.results(student_id);

-- updated_at triggers
do $$ declare t text;
begin
  foreach t in array array['exam_students','exam_subjects','exam_forms','marks']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I; create trigger set_updated_at before update on public.%I for each row execute function public.handle_updated_at();', t, t);
  end loop;
end $$;

-- RLS (read for authenticated; writes for admin/faculty where appropriate)
alter table public.exam_students enable row level security;
alter table public.exam_subjects enable row level security;
alter table public.course_selections enable row level security;
alter table public.exam_forms enable row level security;
alter table public.exam_rooms enable row level security;
alter table public.seat_allotments enable row level security;
alter table public.marks enable row level security;
alter table public.results enable row level security;
alter table public.result_subjects enable row level security;
alter table public.promotion_log enable row level security;

do $$ declare t text;
begin
  foreach t in array array['exam_students','exam_subjects','course_selections','exam_forms','exam_rooms','seat_allotments','marks','results','result_subjects','promotion_log']
  loop
    execute format('drop policy if exists "%1$s_read_auth" on public.%1$I; create policy "%1$s_read_auth" on public.%1$I for select to authenticated using (true);', t);
    execute format('drop policy if exists "%1$s_write_staff" on public.%1$I; create policy "%1$s_write_staff" on public.%1$I for all to authenticated using (public.is_role(array[''SUPER_ADMIN'',''ADMIN'',''FACULTY'']::public.app_role[])) with check (public.is_role(array[''SUPER_ADMIN'',''ADMIN'',''FACULTY'']::public.app_role[]));', t);
  end loop;
end $$;

-- Block student hard-delete when marks exist (soft delete via status).
create or replace function public.prevent_exam_student_delete_if_marks()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.marks m where m.student_id = old.id) then
    raise exception 'Cannot delete student with existing marks; set status to inactive instead.';
  end if;
  return old;
end; $$;

drop trigger if exists trg_prevent_exam_student_delete on public.exam_students;
create trigger trg_prevent_exam_student_delete
before delete on public.exam_students
for each row execute function public.prevent_exam_student_delete_if_marks();

-- Prevent edits to verified marks at DB level.
create or replace function public.prevent_verified_marks_update()
returns trigger language plpgsql as $$
begin
  if old.status = 'verified' then
    raise exception 'Verified marks are read-only.';
  end if;
  return new;
end; $$;

drop trigger if exists trg_prevent_verified_marks_update on public.marks;
create trigger trg_prevent_verified_marks_update
before update on public.marks
for each row execute function public.prevent_verified_marks_update();

-- Promotion helper: validates prerequisites and updates students in a transaction.
create or replace function public.promote_exam_students(
  p_student_ids uuid[],
  p_to_year int,
  p_to_semester int,
  p_academic_year text
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
  v_student record;
  v_has_result boolean;
  v_has_pass boolean;
begin
  if array_length(p_student_ids, 1) is null then
    raise exception 'No students selected.';
  end if;

  foreach v_student.id in array p_student_ids loop
    select id, current_year, current_semester, status
      into v_student
      from public.exam_students
     where id = v_student.id
     for update;

    if not found then
      raise exception 'Student % not found.', v_student.id;
    end if;
    if v_student.status <> 'active' then
      raise exception 'Only active students can be promoted (%).', v_student.id;
    end if;

    select exists (
      select 1 from public.results r
       where r.student_id = v_student.id and r.semester = v_student.current_semester
    ) into v_has_result;

    select exists (
      select 1 from public.results r
       where r.student_id = v_student.id and r.semester = v_student.current_semester and r.result_status = 'P'
    ) into v_has_pass;

    if not v_has_result or not v_has_pass then
      raise exception 'Student % is missing a passing result for semester %.', v_student.id, v_student.current_semester;
    end if;

    insert into public.promotion_log (student_id, from_year, from_semester, to_year, to_semester, academic_year, promoted_by)
    values (v_student.id, v_student.current_year, v_student.current_semester, p_to_year, p_to_semester, p_academic_year, auth.uid());

    update public.exam_students
       set current_year = p_to_year,
           current_semester = p_to_semester
     where id = v_student.id;

    v_count := v_count + 1;
  end loop;

  return v_count;
end; $$;
