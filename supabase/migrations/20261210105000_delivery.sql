-- 06 delivery & timetable
set search_path = public, extensions;

create table public.subject_offerings (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete restrict,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  coordinator_faculty_id uuid references public.faculty (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, semester_id, subject_id),
  unique (id, course_id, semester_id, academic_year_id),
  constraint offerings_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint offerings_semester_year_fk
    foreign key (semester_id, academic_year_id)
    references public.semesters (id, academic_year_id) on delete restrict
);

create index offerings_subject_idx on public.subject_offerings (subject_id);
create index offerings_semester_idx on public.subject_offerings (semester_id);
create index offerings_year_idx on public.subject_offerings (academic_year_id);
create index offerings_coordinator_idx on public.subject_offerings (coordinator_faculty_id);

create table public.faculty_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculty (id) on delete cascade,
  subject_offering_id uuid not null references public.subject_offerings (id) on delete cascade,
  assignment_role text not null default 'primary' check (assignment_role in ('primary', 'guest', 'assistant')),
  assigned_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (faculty_id, subject_offering_id)
);

create index fsa_offering_idx on public.faculty_subject_assignments (subject_offering_id);
create index fsa_faculty_idx on public.faculty_subject_assignments (faculty_id);

create table public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  start_time time not null,
  end_time time not null,
  slot_order smallint not null unique,
  created_at timestamptz not null default now(),
  constraint timetable_slots_time check (end_time > start_time)
);

create table public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  course_id uuid not null references public.courses (id) on delete restrict,
  semester_id uuid not null,
  section_id uuid not null,
  subject_offering_id uuid not null,
  faculty_id uuid not null references public.faculty (id) on delete restrict,
  classroom_id uuid references public.classrooms (id) on delete restrict,
  day_of_week smallint not null check (day_of_week between 1 and 6), -- 1 = Monday
  slot_id uuid not null references public.timetable_slots (id) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint timetable_semester_course_fk
    foreign key (semester_id, course_id)
    references public.semesters (id, course_id) on delete restrict,
  constraint timetable_section_fk
    foreign key (section_id, course_id, semester_id)
    references public.class_sections (id, course_id, semester_id) on delete restrict,
  constraint timetable_offering_fk
    foreign key (subject_offering_id, course_id, semester_id, academic_year_id)
    references public.subject_offerings (id, course_id, semester_id, academic_year_id) on delete restrict
);

create index timetable_year_idx on public.timetable_entries (academic_year_id);
create index timetable_semester_idx on public.timetable_entries (semester_id);
create index timetable_section_idx on public.timetable_entries (section_id);
create index timetable_faculty_idx on public.timetable_entries (faculty_id);
create index timetable_classroom_idx on public.timetable_entries (classroom_id);
create index timetable_offering_idx on public.timetable_entries (subject_offering_id);

-- Conflicts are scoped to one academic year + weekly schedule, so historical
-- years can reuse the same slot/faculty/room.
create unique index timetable_section_slot_uq
  on public.timetable_entries (academic_year_id, section_id, day_of_week, slot_id)
  where is_active;

create unique index timetable_faculty_slot_uq
  on public.timetable_entries (academic_year_id, faculty_id, day_of_week, slot_id)
  where is_active;

create unique index timetable_classroom_slot_uq
  on public.timetable_entries (academic_year_id, classroom_id, day_of_week, slot_id)
  where is_active and classroom_id is not null;

create trigger subject_offerings_set_updated_at
  before update on public.subject_offerings
  for each row execute function public.set_updated_at();
create trigger timetable_entries_set_updated_at
  before update on public.timetable_entries
  for each row execute function public.set_updated_at();
