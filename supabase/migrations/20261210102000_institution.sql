-- 03 institution: departments, courses, academic years, semester periods, rooms
set search_path = public, extensions;

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  name text not null,
  short_name text,
  email citext,
  phone text,
  hod_faculty_id uuid, -- FK added after faculty table exists
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id) on delete restrict,
  code citext not null unique,
  name text not null,
  degree_type text not null,
  duration_years smallint not null check (duration_years between 1 and 6),
  total_semesters smallint not null check (total_semesters between 1 and 12),
  intake_capacity integer check (intake_capacity is null or intake_capacity > 0),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_semesters_match check (total_semesters = duration_years * 2)
);

create index courses_department_idx on public.courses (department_id);

create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, -- e.g. 2026-27
  start_date date not null,
  end_date date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_years_dates check (end_date > start_date)
);

create unique index academic_years_one_active on public.academic_years (is_active) where is_active;

-- Semester periods are cohort/course specific: an academic year holds
-- numbers 1,3,5,7 in the odd term and 2,4,6,8 in the even term.
create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  course_id uuid not null references public.courses (id) on delete restrict,
  number smallint not null check (number between 1 and 12),
  term public.semester_term not null,
  start_date date not null,
  end_date date not null,
  status public.semester_status not null default 'upcoming',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint semesters_dates check (end_date > start_date),
  constraint semesters_term_matches_number check (
    (number % 2 = 1 and term = 'odd') or (number % 2 = 0 and term = 'even')
  ),
  unique (academic_year_id, course_id, number),
  unique (id, course_id),
  unique (id, academic_year_id),
  unique (id, course_id, academic_year_id)
);

create index semesters_academic_year_idx on public.semesters (academic_year_id);
create index semesters_course_idx on public.semesters (course_id);
create index semesters_status_idx on public.semesters (status);

create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text,
  building text,
  floor smallint,
  capacity integer not null check (capacity > 0),
  room_type text not null default 'lecture' check (room_type in ('lecture', 'lab', 'seminar', 'exam')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger departments_set_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();
create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();
create trigger academic_years_set_updated_at
  before update on public.academic_years
  for each row execute function public.set_updated_at();
create trigger semesters_set_updated_at
  before update on public.semesters
  for each row execute function public.set_updated_at();
create trigger classrooms_set_updated_at
  before update on public.classrooms
  for each row execute function public.set_updated_at();
