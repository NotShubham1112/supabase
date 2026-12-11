-- 04 curriculum: subjects, curriculum map, class sections/divisions
set search_path = public, extensions;

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  name text not null,
  department_id uuid references public.departments (id) on delete set null,
  credits numeric(3, 1) not null check (credits > 0),
  subject_type public.subject_type not null default 'theory',
  theory_hours smallint not null default 0 check (theory_hours >= 0),
  practical_hours smallint not null default 0 check (practical_hours >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subjects_department_idx on public.subjects (department_id);
create index subjects_name_trgm_idx on public.subjects using gin (name extensions.gin_trgm_ops);

create table public.course_subjects (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  semester_number smallint not null check (semester_number between 1 and 12),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  is_elective boolean not null default false,
  created_at timestamptz not null default now(),
  unique (course_id, semester_number, subject_id)
);

create index course_subjects_course_idx on public.course_subjects (course_id, semester_number);
create index course_subjects_subject_idx on public.course_subjects (subject_id);

create table public.class_sections (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  division text not null check (division in ('A', 'B', 'C', 'D', 'E')),
  strength integer check (strength is null or strength >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, semester_id, division),
  unique (id, course_id, semester_id),
  constraint class_sections_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint class_sections_semester_year_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict
);

create index class_sections_semester_idx on public.class_sections (semester_id);
create index class_sections_year_idx on public.class_sections (academic_year_id);

create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();
create trigger class_sections_set_updated_at
  before update on public.class_sections
  for each row execute function public.set_updated_at();
