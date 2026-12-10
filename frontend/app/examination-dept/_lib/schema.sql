-- Examination Department schema (Supabase / Postgres)
-- Place in Supabase SQL editor or migration. Types mirror frontend/app/examination-dept/_types/database.ts

create extension if not exists pgcrypto;

create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  prn text not null unique,
  roll_no text not null,
  name text not null,
  email text not null,
  dept_id uuid not null references departments(id) on delete restrict,
  year int not null check (year between 1 and 4),
  semester int not null check (semester between 1 and 8),
  batch text not null,
  status text not null default 'active' check (status in ('active','inactive','left')),
  photo_url text,
  gender text not null default 'Other' check (gender in ('Male','Female','Other')),
  contact text not null,
  address text,
  admission_year int not null,
  created_at timestamptz not null default now(),
  unique (dept_id, roll_no)
);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  dept_id uuid not null references departments(id) on delete restrict,
  year int not null check (year between 1 and 4),
  semester int not null check (semester between 1 and 8),
  credits int not null default 0 check (credits >= 0),
  internal_max int not null default 30,
  external_max int not null default 70,
  passing_total int not null default 40,
  component_wise_pass boolean not null default false,
  min_internal int,
  min_external int
);

create table if not exists course_selections (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  subject_id uuid not null references subjects(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  academic_year text not null,
  created_at timestamptz not null default now(),
  unique (student_id, subject_id, semester)
);

create table if not exists exam_forms (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  academic_year text not null,
  form_status text not null default 'pending' check (form_status in ('pending','approved')),
  exam_seat_no text,
  created_at timestamptz not null default now(),
  unique (student_id, semester, academic_year)
);

create table if not exists exam_rooms (
  id uuid primary key default gen_random_uuid(),
  room_no text not null unique,
  capacity int not null check (capacity > 0)
);

create table if not exists seat_allotments (
  id uuid primary key default gen_random_uuid(),
  exam_form_id uuid not null references exam_forms(id) on delete cascade,
  room_id uuid not null references exam_rooms(id) on delete restrict,
  seat_no text not null,
  exam_session text not null,
  created_at timestamptz not null default now(),
  unique (room_id, seat_no, exam_session)
);

create table if not exists marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  subject_id uuid not null references subjects(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  internal int,
  external int,
  tw int,
  entered_by text,
  status text not null default 'draft' check (status in ('draft','submitted','verified')),
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, semester)
);

create table if not exists results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  semester int not null check (semester between 1 and 8),
  sgpa numeric(4,2),
  credits_attempted int not null default 0,
  credits_earned int not null default 0,
  result_status text not null check (result_status in ('P','F')),
  computed_at timestamptz not null default now(),
  unique (student_id, semester)
);

create table if not exists result_subjects (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references results(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete restrict,
  grade text not null,
  credits_earned int not null default 0,
  passed boolean not null default false,
  unique (result_id, subject_id)
);

create table if not exists promotion_log (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete restrict,
  from_semester int not null,
  to_semester int not null,
  from_year int not null,
  to_year int not null,
  academic_year text not null,
  promoted_at timestamptz not null default now()
);

create index if not exists idx_students_dept_year_sem on students(dept_id, year, semester);
create index if not exists idx_students_prn on students(prn);
create index if not exists idx_marks_student_subject_sem on marks(student_id, subject_id, semester);
create index if not exists idx_course_selections_student_sem on course_selections(student_id, semester);

-- Seed departments (matches UI)
insert into departments (code, name, slug) values
  ('CSE', 'Computer Science & Engineering', 'computer-science-engineering'),
  ('ECE', 'Electronics & Communication', 'electronics-communication'),
  ('ME',  'Mechanical Engineering', 'mechanical-engineering'),
  ('CE',  'Civil Engineering', 'civil-engineering'),
  ('EE',  'Electrical Engineering', 'electrical-engineering')
on conflict (code) do nothing;
