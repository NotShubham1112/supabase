-- College ERP schema (Supabase/Postgres)
create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT','STUDENT');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  role public.app_role not null default 'STUDENT',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  hod_name text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  department_id uuid references public.departments(id) on delete set null,
  degree_type text,
  duration_years int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  start_date date,
  end_date date,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faculty (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  employee_id text not null unique,
  full_name text not null,
  email text,
  phone text,
  department_id uuid references public.departments(id) on delete set null,
  designation text,
  qualification text,
  experience_years numeric(4,1),
  joining_date date,
  employment_type text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  course_id uuid references public.courses(id) on delete set null,
  semester int,
  credits int,
  faculty_id uuid references public.faculty(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  enrollment_number text not null unique,
  first_name text not null,
  middle_name text,
  last_name text not null,
  date_of_birth date,
  gender text,
  phone text,
  email text,
  address text,
  profile_photo_url text,
  department_id uuid references public.departments(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  semester int,
  admission_date date,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guardians (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  name text not null,
  relationship text,
  phone text,
  email text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  semester int,
  status text not null default 'Enrolled',
  created_at timestamptz not null default now()
);

create table if not exists public.class_sections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  course_id uuid references public.courses(id) on delete cascade,
  semester int,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.faculty_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (faculty_id, subject_id, academic_year_id)
);

create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  semester int,
  subject_id uuid references public.subjects(id) on delete set null,
  faculty_id uuid references public.faculty(id) on delete set null,
  classroom text,
  day_of_week text not null,
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  semester int,
  date date not null,
  status text not null check (status in ('Present','Absent','Late')),
  marked_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, subject_id, date)
);

create table if not exists public.examinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_type text,
  course_id uuid references public.courses(id) on delete set null,
  semester int,
  exam_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.examination_subjects (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  max_marks numeric(6,2) not null default 100,
  passing_marks numeric(6,2) not null default 40,
  exam_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.examination_results (
  id uuid primary key default gen_random_uuid(),
  examination_subject_id uuid not null references public.examination_subjects(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  marks_obtained numeric(6,2),
  grade text,
  pass_fail text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (examination_subject_id, student_id)
);

create table if not exists public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  course_id uuid references public.courses(id) on delete set null,
  academic_year_id uuid references public.academic_years(id) on delete set null,
  amount numeric(12,2) not null default 0,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  fee_structure_id uuid references public.fee_structures(id) on delete set null,
  amount_due numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  status text not null default 'Pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_fee_id uuid not null references public.student_fees(id) on delete cascade,
  amount numeric(12,2) not null,
  payment_date date not null default current_date,
  payment_method text,
  transaction_id text,
  status text not null default 'Paid',
  received_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  target_audience text not null default 'All',
  department_id uuid references public.departments(id) on delete set null,
  published boolean not null default false,
  expires_on date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_type text not null check (owner_type in ('student','faculty','general')),
  owner_id uuid,
  title text not null,
  file_name text not null,
  file_path text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_students_department on public.students(department_id);
create index if not exists idx_students_course on public.students(course_id);
create index if not exists idx_students_status on public.students(status);
create index if not exists idx_faculty_department on public.faculty(department_id);
create index if not exists idx_subjects_course on public.subjects(course_id);
create index if not exists idx_attendance_student_date on public.attendance(student_id, date);
create index if not exists idx_attendance_subject_date on public.attendance(subject_id, date);
create index if not exists idx_fee_payments_student_fee on public.fee_payments(student_fee_id);
create index if not exists idx_results_student on public.examination_results(student_id);

create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

do $$ declare t text;
begin
  foreach t in array array['profiles','departments','courses','academic_years','faculty','subjects','students','guardians','timetable_entries','attendance','examinations','examination_results','fee_structures','student_fees','announcements']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I; create trigger set_updated_at before update on public.%I for each row execute function public.handle_updated_at();', t, t);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'STUDENT')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.courses enable row level security;
alter table public.academic_years enable row level security;
alter table public.faculty enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.guardians enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.class_sections enable row level security;
alter table public.faculty_subject_assignments enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.attendance enable row level security;
alter table public.examinations enable row level security;
alter table public.examination_subjects enable row level security;
alter table public.examination_results enable row level security;
alter table public.fee_structures enable row level security;
alter table public.student_fees enable row level security;
alter table public.fee_payments enable row level security;
alter table public.announcements enable row level security;
alter table public.documents enable row level security;
alter table public.activity_logs enable row level security;

create or replace function public.is_role(roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = any(roles));
$$;

-- profiles
drop policy if exists "profiles_read_own_or_admin" on public.profiles;
create policy "profiles_read_own_or_admin" on public.profiles for select using (id = auth.uid() or public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid() or public.is_role(array['SUPER_ADMIN']::public.app_role[]));
drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert" on public.profiles for insert with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]) or id = auth.uid());

-- generic admin-managed tables
do $$ declare t text;
begin
  foreach t in array array['departments','courses','academic_years','subjects','class_sections','timetable_entries','examinations','examination_subjects','fee_structures','announcements']
  loop
    execute format('drop policy if exists "%1$s_read_auth" on public.%1$I; create policy "%1$s_read_auth" on public.%1$I for select to authenticated using (true);', t);
    execute format('drop policy if exists "%1$s_write_admin" on public.%1$I; create policy "%1$s_write_admin" on public.%1$I for all to authenticated using (public.is_role(array[''SUPER_ADMIN'',''ADMIN'']::public.app_role[])) with check (public.is_role(array[''SUPER_ADMIN'',''ADMIN'']::public.app_role[]));', t);
  end loop;
end $$;

-- students
drop policy if exists "students_read" on public.students;
create policy "students_read" on public.students for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[]) or user_id = auth.uid()
);
drop policy if exists "students_write" on public.students;
create policy "students_write" on public.students for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- guardians
drop policy if exists "guardians_read" on public.guardians;
create policy "guardians_read" on public.guardians for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[])
  or exists (select 1 from public.students s where s.id = guardians.student_id and s.user_id = auth.uid())
);
drop policy if exists "guardians_write" on public.guardians;
create policy "guardians_write" on public.guardians for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- faculty
drop policy if exists "faculty_read" on public.faculty;
create policy "faculty_read" on public.faculty for select to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[]) or user_id = auth.uid());
drop policy if exists "faculty_write" on public.faculty;
create policy "faculty_write" on public.faculty for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- attendance
drop policy if exists "attendance_read" on public.attendance;
create policy "attendance_read" on public.attendance for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[])
  or exists (select 1 from public.students s where s.id = attendance.student_id and s.user_id = auth.uid())
);
drop policy if exists "attendance_write" on public.attendance;
create policy "attendance_write" on public.attendance for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[]));

-- results
drop policy if exists "results_read" on public.examination_results;
create policy "results_read" on public.examination_results for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[])
  or exists (select 1 from public.students s where s.id = examination_results.student_id and s.user_id = auth.uid())
);
drop policy if exists "results_write" on public.examination_results;
create policy "results_write" on public.examination_results for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[]));

-- fees
drop policy if exists "student_fees_read" on public.student_fees;
create policy "student_fees_read" on public.student_fees for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[])
  or exists (select 1 from public.students s where s.id = student_fees.student_id and s.user_id = auth.uid())
);
drop policy if exists "student_fees_write" on public.student_fees;
create policy "student_fees_write" on public.student_fees for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[]));

drop policy if exists "fee_payments_read" on public.fee_payments;
create policy "fee_payments_read" on public.fee_payments for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[])
  or exists (select 1 from public.student_fees sf join public.students s on s.id=sf.student_id where sf.id = fee_payments.student_fee_id and s.user_id = auth.uid())
);
drop policy if exists "fee_payments_write" on public.fee_payments;
create policy "fee_payments_write" on public.fee_payments for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN','ACCOUNTANT']::public.app_role[]));

-- documents
drop policy if exists "documents_read" on public.documents;
create policy "documents_read" on public.documents for select to authenticated using (
  public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[])
  or (owner_type='student' and exists (select 1 from public.students s where s.id = documents.owner_id and s.user_id = auth.uid()))
  or (owner_type='faculty' and exists (select 1 from public.faculty f where f.id = documents.owner_id and f.user_id = auth.uid()))
  or owner_type='general'
);
drop policy if exists "documents_write" on public.documents;
create policy "documents_write" on public.documents for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[]));

-- enrollments/assignments/logs
drop policy if exists "enrollments_read" on public.student_enrollments;
create policy "enrollments_read" on public.student_enrollments for select to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY','ACCOUNTANT']::public.app_role[]) or exists (select 1 from public.students s where s.id=student_enrollments.student_id and s.user_id=auth.uid()));
drop policy if exists "enrollments_write" on public.student_enrollments;
create policy "enrollments_write" on public.student_enrollments for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));

drop policy if exists "fsa_read" on public.faculty_subject_assignments;
create policy "fsa_read" on public.faculty_subject_assignments for select to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN','FACULTY']::public.app_role[]));
drop policy if exists "fsa_write" on public.faculty_subject_assignments;
create policy "fsa_write" on public.faculty_subject_assignments for all to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[])) with check (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));

drop policy if exists "logs_read" on public.activity_logs;
create policy "logs_read" on public.activity_logs for select to authenticated using (public.is_role(array['SUPER_ADMIN','ADMIN']::public.app_role[]));
drop policy if exists "logs_write" on public.activity_logs;
create policy "logs_write" on public.activity_logs for insert to authenticated with check (auth.uid() is not null);

-- storage bucket for documents
insert into storage.buckets (id, name, public) values ('documents','documents', false)
on conflict (id) do nothing;
