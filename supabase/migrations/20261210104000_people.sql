-- 05 people: students, addresses, guardians, faculty, enrollments
set search_path = public, extensions;

-- support composite FK: admission course must belong to admission department
alter table public.courses
  add constraint courses_id_department_uq unique (id, department_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete set null,
  prn citext not null unique,
  first_name text not null,
  middle_name text,
  last_name text not null,
  date_of_birth date,
  gender public.gender_type,
  blood_group text,
  email citext,
  phone text,
  alternate_phone text,
  photo_url text,
  admission_date date not null,
  admission_academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  admission_department_id uuid not null references public.departments (id) on delete restrict,
  admission_course_id uuid not null,
  current_status public.student_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint students_admission_course_fk
    foreign key (admission_course_id, admission_department_id)
    references public.courses (id, department_id) on delete restrict
);

create index students_user_idx on public.students (user_id);
create index students_status_idx on public.students (current_status);
create index students_admission_year_idx on public.students (admission_academic_year_id);
create index students_admission_course_idx on public.students (admission_course_id);
create index students_name_idx on public.students (lower(last_name), lower(first_name));
create index students_name_trgm_idx on public.students
  using gin ((first_name || ' ' || coalesce(middle_name, '') || ' ' || last_name) extensions.gin_trgm_ops);
create index students_email_idx on public.students (email);
create index students_phone_idx on public.students (phone);

create table public.student_addresses (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  address_type public.address_type not null,
  line1 text not null,
  line2 text,
  city text not null,
  district text,
  state text not null,
  postal_code text,
  country text not null default 'India',
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, address_type)
);

create index student_addresses_student_idx on public.student_addresses (student_id);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  relation public.guardian_relation not null,
  full_name text not null,
  phone text not null,
  email citext,
  occupation text,
  annual_income numeric(12, 2) check (annual_income is null or annual_income >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guardians_student_idx on public.guardians (student_id);
create unique index guardians_one_primary on public.guardians (student_id) where is_primary;

create table public.faculty (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete set null,
  employee_id citext not null unique,
  first_name text not null,
  middle_name text,
  last_name text not null,
  date_of_birth date,
  gender public.gender_type,
  email citext unique,
  phone text,
  department_id uuid not null references public.departments (id) on delete restrict,
  designation text not null,
  qualification text,
  specialization text,
  joining_date date not null,
  employment_type public.employment_type not null default 'permanent',
  status public.faculty_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index faculty_user_idx on public.faculty (user_id);
create index faculty_department_idx on public.faculty (department_id);
create index faculty_status_idx on public.faculty (status);
create index faculty_name_idx on public.faculty (lower(last_name), lower(first_name));

alter table public.departments
  add constraint departments_hod_faculty_fk
  foreign key (hod_faculty_id) references public.faculty (id) on delete set null;

create table public.faculty_departments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty (id) on delete cascade,
  department_id uuid not null references public.departments (id) on delete cascade,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (faculty_id, department_id)
);

create index faculty_departments_department_idx on public.faculty_departments (department_id);

-- Enrollment history: one row per student per semester period. Promotion adds a
-- row; earlier rows are never overwritten.
create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  semester_id uuid not null,
  course_id uuid not null references public.courses (id) on delete restrict,
  section_id uuid not null,
  roll_number citext not null,
  status public.enrollment_status not null default 'enrolled',
  enrolled_on date not null default current_date,
  promoted_from_id uuid references public.student_enrollments (id) on delete set null,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, semester_id),
  unique (section_id, roll_number),
  unique (id, student_id),
  unique (id, student_id, semester_id),
  unique (id, semester_id, section_id),
  constraint enrollments_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint enrollments_semester_year_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict,
  constraint enrollments_section_fk
    foreign key (section_id, course_id, semester_id)
    references public.class_sections (id, course_id, semester_id) on delete restrict
);

create index enrollments_student_idx on public.student_enrollments (student_id);
create index enrollments_semester_idx on public.student_enrollments (semester_id);
create index enrollments_section_idx on public.student_enrollments (section_id);
create index enrollments_year_idx on public.student_enrollments (academic_year_id);
create index enrollments_course_idx on public.student_enrollments (course_id);
create index enrollments_status_idx on public.student_enrollments (status);

-- identity helpers -----------------------------------------------------------
create or replace function private.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select s.id from public.students s where s.user_id = auth.uid() limit 1;
$$;

create or replace function private.current_faculty_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select f.id from public.faculty f where f.user_id = auth.uid() limit 1;
$$;

revoke execute on function private.current_student_id() from public, anon;
revoke execute on function private.current_faculty_id() from public, anon;
grant execute on function private.current_student_id() to authenticated, service_role;
grant execute on function private.current_faculty_id() to authenticated, service_role;

create trigger students_set_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();
create trigger student_addresses_set_updated_at
  before update on public.student_addresses
  for each row execute function public.set_updated_at();
create trigger guardians_set_updated_at
  before update on public.guardians
  for each row execute function public.set_updated_at();
create trigger faculty_set_updated_at
  before update on public.faculty
  for each row execute function public.set_updated_at();
create trigger student_enrollments_set_updated_at
  before update on public.student_enrollments
  for each row execute function public.set_updated_at();
