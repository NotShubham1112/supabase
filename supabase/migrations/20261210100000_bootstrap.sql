-- 01 bootstrap: extensions, schemas, enums, shared helpers
set search_path = public, extensions;

create extension if not exists "citext" with schema extensions;
create extension if not exists "pg_trgm" with schema extensions;

create schema if not exists private;
create schema if not exists staging;

revoke all on schema private from public;
revoke all on schema staging from public;
grant usage on schema private to authenticated, service_role;
grant usage on schema staging to service_role;

-- enums ---------------------------------------------------------------------
create type public.gender_type as enum ('male', 'female', 'other');
create type public.user_status as enum ('active', 'inactive', 'suspended');
create type public.student_status as enum ('active', 'inactive', 'graduated', 'withdrawn', 'discontinued');
create type public.enrollment_status as enum ('enrolled', 'promoted', 'completed', 'withdrawn', 'discontinued');
create type public.semester_term as enum ('odd', 'even');
create type public.semester_status as enum ('upcoming', 'ongoing', 'completed');
create type public.address_type as enum ('permanent', 'current');
create type public.guardian_relation as enum ('father', 'mother', 'guardian', 'other');
create type public.subject_type as enum ('theory', 'practical', 'tutorial', 'project', 'elective');
create type public.employment_type as enum ('permanent', 'contract', 'visiting', 'part_time');
create type public.faculty_status as enum ('active', 'inactive', 'on_leave', 'retired');
create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');
create type public.attendance_session_status as enum ('open', 'submitted', 'cancelled');
create type public.exam_type as enum ('internal', 'midterm', 'semester', 'practical', 'viva', 'supplementary');
create type public.exam_status as enum ('draft', 'scheduled', 'ongoing', 'completed', 'published', 'cancelled');
create type public.result_status as enum ('draft', 'submitted', 'verified', 'published', 'corrected');
create type public.fee_status as enum ('pending', 'partially_paid', 'paid', 'waived', 'overdue');
create type public.payment_method as enum ('cash', 'upi', 'card', 'net_banking', 'cheque', 'dd', 'online');
create type public.payment_status as enum ('posted', 'reversed');
create type public.announcement_status as enum ('draft', 'published', 'archived');
create type public.announcement_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.announcement_category as enum ('general', 'academic', 'examination', 'fee', 'event', 'emergency');
create type public.document_category as enum ('identity', 'academic', 'financial', 'certificate', 'other');
create type public.document_owner_type as enum ('student', 'faculty', 'department', 'other');
create type public.import_status as enum ('pending', 'validating', 'validated', 'committing', 'committed', 'failed');

-- shared trigger helpers ------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
