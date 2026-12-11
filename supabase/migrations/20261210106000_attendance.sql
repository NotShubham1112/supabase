-- 07 attendance: sessions and per-student records
set search_path = public, extensions;

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  subject_offering_id uuid not null,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  section_id uuid not null,
  faculty_id uuid not null references public.faculty (id) on delete restrict,
  session_date date not null,
  lecture_no smallint not null check (lecture_no between 1 and 12),
  start_time time,
  end_time time,
  topic text,
  status public.attendance_session_status not null default 'open',
  submitted_at timestamptz,
  locked_at timestamptz,
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_offering_id, section_id, session_date, lecture_no),
  unique (id, semester_id),
  unique (id, semester_id, section_id),
  constraint attendance_session_offering_fk
    foreign key (subject_offering_id, course_id, semester_id, academic_year_id)
    references public.subject_offerings (id, course_id, semester_id, academic_year_id) on delete restrict,
  constraint attendance_session_section_fk
    foreign key (section_id, course_id, semester_id)
    references public.class_sections (id, course_id, semester_id) on delete restrict,
  constraint attendance_session_time check (end_time is null or start_time is null or end_time > start_time)
);

create index attendance_sessions_date_idx on public.attendance_sessions (session_date);
create index attendance_sessions_offering_idx on public.attendance_sessions (subject_offering_id);
create index attendance_sessions_section_idx on public.attendance_sessions (section_id);
create index attendance_sessions_faculty_idx on public.attendance_sessions (faculty_id);
create index attendance_sessions_semester_idx on public.attendance_sessions (semester_id);
create index attendance_sessions_status_idx on public.attendance_sessions (status);

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  enrollment_id uuid not null,
  student_id uuid not null references public.students (id) on delete cascade,
  semester_id uuid not null,
  section_id uuid not null,
  status public.attendance_status not null,
  remarks text,
  marked_by uuid references public.profiles (id) on delete set null,
  marked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (session_id, student_id),
  constraint attendance_record_session_fk
    foreign key (session_id, semester_id, section_id)
    references public.attendance_sessions (id, semester_id, section_id) on delete cascade,
  constraint attendance_record_enrollment_fk
    foreign key (enrollment_id, student_id, semester_id)
    references public.student_enrollments (id, student_id, semester_id) on delete cascade
);

create index attendance_records_session_idx on public.attendance_records (session_id);
create index attendance_records_student_idx on public.attendance_records (student_id);
create index attendance_records_enrollment_idx on public.attendance_records (enrollment_id);
create index attendance_records_status_idx on public.attendance_records (status);

-- guards ---------------------------------------------------------------------
create or replace function private.attendance_session_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_claims text := current_setting('request.jwt.claims', true);
begin
  if tg_op = 'INSERT' then
    if new.marked_by is null then
      new.marked_by := v_actor;
    end if;
    -- an API caller must be assigned to the offering (admins excepted)
    if v_actor is not null and not private.is_admin() then
      if not exists (
        select 1
        from public.faculty_subject_assignments fsa
        join public.faculty f on f.id = fsa.faculty_id
        where fsa.subject_offering_id = new.subject_offering_id
          and f.user_id = v_actor
      ) then
        raise exception 'Faculty is not assigned to this subject offering'
          using errcode = '42501';
      end if;
    end if;
    return new;
  end if;

  -- updates: locked/submitted sessions are frozen for non-admins
  if (old.locked_at is not null or old.status = 'submitted')
     and (v_claims is null or v_claims = '') then
    return new;
  end if;

  if old.locked_at is not null and not private.is_admin() then
    raise exception 'Attendance session is locked' using errcode = '42501';
  end if;

  if old.status = 'submitted'
     and not private.is_admin()
     and (new.session_date <> old.session_date
       or new.lecture_no <> old.lecture_no
       or new.section_id <> old.section_id
       or new.subject_offering_id <> old.subject_offering_id) then
    raise exception 'Submitted attendance session cannot be restructured' using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function private.attendance_record_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_session public.attendance_sessions%rowtype;
  v_claims text := current_setting('request.jwt.claims', true);
  v_session_id uuid;
begin
  if tg_op = 'DELETE' then
    v_session_id := old.session_id;
  else
    v_session_id := new.session_id;
  end if;

  select * into v_session from public.attendance_sessions where id = v_session_id;

  if v_session.locked_at is not null or v_session.status = 'submitted' then
    if v_claims is not null and v_claims <> '' and not private.is_admin() then
      raise exception 'Attendance for a submitted session is read-only' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  if new.marked_by is null then
    new.marked_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger attendance_sessions_guard
  before insert or update on public.attendance_sessions
  for each row execute function private.attendance_session_guard();

create trigger attendance_records_guard
  before insert or update or delete on public.attendance_records
  for each row execute function private.attendance_record_guard();

create trigger attendance_sessions_set_updated_at
  before update on public.attendance_sessions
  for each row execute function public.set_updated_at();

-- summary view ---------------------------------------------------------------
create or replace view public.v_attendance_summary
with (security_invoker = true)
as
select
  ar.student_id,
  s.subject_offering_id,
  s.section_id,
  count(*) filter (where ar.status in ('present', 'late')) as attended_sessions,
  count(*) filter (where ar.status = 'absent') as absent_sessions,
  count(*) as total_sessions,
  round(
    100.0 * count(*) filter (where ar.status in ('present', 'late')) / nullif(count(*), 0),
    2
  ) as attendance_percentage
from public.attendance_records ar
join public.attendance_sessions s on s.id = ar.session_id
where s.status = 'submitted'
group by ar.student_id, s.subject_offering_id, s.section_id;

comment on view public.v_attendance_summary is
  'Per student x subject offering attendance percentage over submitted sessions.';
