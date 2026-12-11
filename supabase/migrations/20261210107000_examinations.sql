-- 08 examinations: exams, subjects, results and lifecycle
set search_path = public, extensions;

create table public.grade_bands (
  id uuid primary key default gen_random_uuid(),
  grade text not null unique,
  min_percentage numeric(5, 2) not null check (min_percentage between 0 and 100),
  max_percentage numeric(5, 2) not null check (max_percentage between 0 and 100),
  grade_point numeric(4, 2) not null check (grade_point between 0 and 10),
  is_pass boolean not null default true,
  created_at timestamptz not null default now(),
  constraint grade_bands_range check (max_percentage >= min_percentage)
);

create table public.examinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type public.exam_type not null,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  start_date date not null,
  end_date date not null,
  status public.exam_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, academic_year_id, course_id, semester_id),
  unique (id, course_id, semester_id, academic_year_id),
  constraint examinations_dates check (end_date >= start_date),
  constraint examinations_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint examinations_semester_year_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict
);

create index examinations_year_idx on public.examinations (academic_year_id);
create index examinations_semester_idx on public.examinations (semester_id);
create index examinations_status_idx on public.examinations (status);

create table public.examination_subjects (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null,
  subject_offering_id uuid not null,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  exam_date date,
  start_time time,
  duration_minutes smallint check (duration_minutes is null or duration_minutes > 0),
  max_marks numeric(6, 2) not null check (max_marks > 0),
  passing_marks numeric(6, 2) not null check (passing_marks >= 0),
  internal_max numeric(6, 2) not null default 0 check (internal_max >= 0),
  external_max numeric(6, 2) not null default 0 check (external_max >= 0),
  practical_max numeric(6, 2) not null default 0 check (practical_max >= 0),
  classroom_id uuid references public.classrooms (id) on delete set null,
  invigilator_faculty_id uuid references public.faculty (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (examination_id, subject_offering_id),
  unique (id, semester_id),
  constraint exam_subjects_passing check (passing_marks <= max_marks),
  constraint exam_subjects_exam_fk
    foreign key (examination_id, course_id, semester_id, academic_year_id)
    references public.examinations (id, course_id, semester_id, academic_year_id) on delete cascade,
  constraint exam_subjects_offering_fk
    foreign key (subject_offering_id, course_id, semester_id, academic_year_id)
    references public.subject_offerings (id, course_id, semester_id, academic_year_id) on delete restrict
);

create index exam_subjects_exam_idx on public.examination_subjects (examination_id);
create index exam_subjects_offering_idx on public.examination_subjects (subject_offering_id);
create index exam_subjects_date_idx on public.examination_subjects (exam_date);

create table public.examination_results (
  id uuid primary key default gen_random_uuid(),
  examination_subject_id uuid not null,
  student_id uuid not null references public.students (id) on delete cascade,
  enrollment_id uuid not null,
  semester_id uuid not null,
  internal_marks numeric(6, 2) default 0 check (internal_marks is null or internal_marks >= 0),
  external_marks numeric(6, 2) default 0 check (external_marks is null or external_marks >= 0),
  practical_marks numeric(6, 2) default 0 check (practical_marks is null or practical_marks >= 0),
  total_marks numeric(7, 2) not null default 0,
  grade text,
  grade_point numeric(4, 2),
  is_pass boolean not null default false,
  is_absent boolean not null default false,
  status public.result_status not null default 'draft',
  entered_by uuid references public.profiles (id) on delete set null,
  entered_at timestamptz,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  published_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  correction_reason text,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (examination_subject_id, student_id),
  constraint exam_results_subject_fk
    foreign key (examination_subject_id, semester_id)
    references public.examination_subjects (id, semester_id) on delete cascade,
  constraint exam_results_enrollment_fk
    foreign key (enrollment_id, student_id, semester_id)
    references public.student_enrollments (id, student_id, semester_id) on delete cascade
);

create index exam_results_student_idx on public.examination_results (student_id);
create index exam_results_subject_idx on public.examination_results (examination_subject_id);
create index exam_results_status_idx on public.examination_results (status);

create table public.examination_result_corrections (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.examination_results (id) on delete cascade,
  previous_total numeric(7, 2),
  new_total numeric(7, 2),
  previous_grade text,
  new_grade text,
  reason text not null,
  corrected_by uuid references public.profiles (id) on delete set null,
  corrected_at timestamptz not null default now()
);

create index exam_corrections_result_idx on public.examination_result_corrections (result_id);

-- result computation ---------------------------------------------------------
create or replace function private.examination_result_compute()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_max numeric;
  v_pass numeric;
  v_percentage numeric;
  v_band public.grade_bands%rowtype;
begin
  select max_marks, passing_marks into v_max, v_pass
  from public.examination_subjects
  where id = new.examination_subject_id;

  new.total_marks := coalesce(new.internal_marks, 0)
                   + coalesce(new.external_marks, 0)
                   + coalesce(new.practical_marks, 0);

  if new.is_absent then
    new.total_marks := 0;
    new.grade := 'AB';
    new.grade_point := 0;
    new.is_pass := false;
    return new;
  end if;

  v_percentage := case when v_max > 0 then (new.total_marks / v_max) * 100 else 0 end;

  select * into v_band
  from public.grade_bands
  where v_percentage >= min_percentage and v_percentage <= max_percentage
  order by min_percentage desc
  limit 1;

  if v_band.id is not null then
    new.grade := v_band.grade;
    new.grade_point := v_band.grade_point;
  end if;

  new.is_pass := new.total_marks >= v_pass;
  return new;
end;
$$;

create trigger examination_results_compute
  before insert or update of internal_marks, external_marks, practical_marks, is_absent
  on public.examination_results
  for each row execute function private.examination_result_compute();

create trigger examination_results_set_updated_at
  before update on public.examination_results
  for each row execute function public.set_updated_at();

create trigger examinations_set_updated_at
  before update on public.examinations
  for each row execute function public.set_updated_at();

-- workflow functions ---------------------------------------------------------
create or replace function private.assert_exam_staff()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- direct database access (seed, migrations, service role over SQL) bypasses
  if coalesce(current_setting('request.jwt.claims', true), '') = '' then
    return;
  end if;
  if not private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']) then
    raise exception 'Examination staff role required' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.submit_exam_results(p_examination_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_officer boolean := coalesce(current_setting('request.jwt.claims', true), '') = ''
    or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']);
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    if not v_officer and private.current_faculty_id() is null then
      raise exception 'Not allowed to submit results' using errcode = '42501';
    end if;
  end if;

  update public.examination_results r
     set status = 'submitted', entered_at = coalesce(r.entered_at, now()),
         entered_by = coalesce(r.entered_by, auth.uid())
   where r.status = 'draft'
     and r.examination_subject_id in (
       select es.id from public.examination_subjects es
       where es.examination_id = p_examination_id
         and (v_officer or exists (
           select 1 from public.faculty_subject_assignments fsa
           join public.faculty f on f.id = fsa.faculty_id
           where fsa.subject_offering_id = es.subject_offering_id
             and f.user_id = auth.uid()
         ))
     );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.verify_exam_results(p_examination_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  perform private.assert_exam_staff();

  update public.examination_results r
     set status = 'verified', verified_at = now(), verified_by = auth.uid()
   where r.status = 'submitted'
     and r.examination_subject_id in (
       select id from public.examination_subjects where examination_id = p_examination_id
     );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.publish_exam_results(p_examination_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_pending integer;
begin
  perform private.assert_exam_staff();

  select count(*) into v_pending
  from public.examination_results r
  join public.examination_subjects es on es.id = r.examination_subject_id
  where es.examination_id = p_examination_id
    and r.status in ('draft', 'submitted');

  if v_pending > 0 then
    raise exception 'Cannot publish: % result(s) are not verified', v_pending;
  end if;

  update public.examination_results r
     set status = 'published', published_at = now(), published_by = auth.uid()
   where r.status = 'verified'
     and r.examination_subject_id in (
       select id from public.examination_subjects where examination_id = p_examination_id
     );

  get diagnostics v_count = row_count;

  update public.examinations
     set status = 'published', published_at = now()
   where id = p_examination_id;

  return v_count;
end;
$$;

create or replace function public.correct_exam_result(
  p_result_id uuid,
  p_internal_marks numeric,
  p_external_marks numeric,
  p_practical_marks numeric,
  p_reason text
)
returns public.examination_results
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old public.examination_results%rowtype;
  v_new public.examination_results%rowtype;
begin
  perform private.assert_exam_staff();

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'A correction reason is required';
  end if;

  select * into v_old from public.examination_results where id = p_result_id for update;
  if not found then
    raise exception 'Result % not found', p_result_id;
  end if;
  if v_old.status not in ('published', 'corrected') then
    raise exception 'Only published results can be corrected';
  end if;

  update public.examination_results
     set internal_marks = p_internal_marks,
         external_marks = p_external_marks,
         practical_marks = p_practical_marks,
         status = 'corrected',
         correction_reason = p_reason
   where id = p_result_id
  returning * into v_new;

  insert into public.examination_result_corrections (
    result_id, previous_total, new_total, previous_grade, new_grade, reason, corrected_by
  ) values (
    p_result_id, v_old.total_marks, v_new.total_marks, v_old.grade, v_new.grade, p_reason, auth.uid()
  );

  return v_new;
end;
$$;

revoke execute on function public.submit_exam_results(uuid) from public, anon;
revoke execute on function public.verify_exam_results(uuid) from public, anon;
revoke execute on function public.publish_exam_results(uuid) from public, anon;
revoke execute on function public.correct_exam_result(uuid, numeric, numeric, numeric, text) from public, anon;
grant execute on function public.submit_exam_results(uuid) to authenticated, service_role;
grant execute on function public.verify_exam_results(uuid) to authenticated, service_role;
grant execute on function public.publish_exam_results(uuid) to authenticated, service_role;
grant execute on function public.correct_exam_result(uuid, numeric, numeric, numeric, text) to authenticated, service_role;

create or replace view public.v_exam_results
with (security_invoker = true)
as
select
  r.id,
  r.student_id,
  s.prn,
  s.first_name,
  s.last_name,
  e.id as examination_id,
  e.name as examination_name,
  e.exam_type,
  e.academic_year_id,
  e.semester_id,
  sub.code as subject_code,
  sub.name as subject_name,
  es.max_marks,
  es.passing_marks,
  r.internal_marks,
  r.external_marks,
  r.practical_marks,
  r.total_marks,
  r.grade,
  r.grade_point,
  r.is_pass,
  r.is_absent,
  r.status,
  r.published_at
from public.examination_results r
join public.examination_subjects es on es.id = r.examination_subject_id
join public.examinations e on e.id = es.examination_id
join public.subject_offerings so on so.id = es.subject_offering_id
join public.subjects sub on sub.id = so.subject_id
join public.students s on s.id = r.student_id;

comment on view public.v_exam_results is 'Result rows with exam, subject and student labels.';
