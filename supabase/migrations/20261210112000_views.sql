-- 13 reporting views (all security_invoker so caller RLS applies)
set search_path = public, extensions;

create or replace view public.v_students_current
with (security_invoker = true)
as
select
  s.id as student_id,
  s.prn,
  s.first_name,
  s.middle_name,
  s.last_name,
  s.first_name || ' ' || coalesce(s.middle_name || ' ', '') || s.last_name as full_name,
  s.email,
  s.phone,
  s.photo_url,
  s.current_status,
  se.id as enrollment_id,
  se.academic_year_id,
  se.semester_id,
  se.course_id,
  se.section_id,
  se.roll_number,
  se.status as enrollment_status,
  c.name as course_name,
  d.name as department_name,
  cs.division,
  sem.number as semester_number
from public.students s
left join lateral (
  select e.*
  from public.student_enrollments e
  join public.academic_years ay on ay.id = e.academic_year_id
  join public.semesters sm on sm.id = e.semester_id
  where e.student_id = s.id
  order by ay.start_date desc, sm.number desc
  limit 1
) se on true
left join public.courses c on c.id = se.course_id
left join public.departments d on d.id = c.department_id
left join public.class_sections cs on cs.id = se.section_id
left join public.semesters sem on sem.id = se.semester_id;

comment on view public.v_students_current is
  'Student identity plus latest enrollment (course, section, roll, semester).';

-- Shape matching the legacy examination module (v_exam_students)
create or replace view public.v_exam_students
with (security_invoker = true)
as
select
  s.id,
  s.prn,
  se.roll_number as roll_no,
  s.first_name || ' ' || coalesce(s.middle_name || ' ', '') || s.last_name as name,
  s.email,
  c.department_id,
  c.department_id as dept_id,
  extract(year from ay.start_date)::integer as admission_year,
  sem.number as current_semester,
  ceil(sem.number / 2.0)::integer as current_year,
  ay.name as batch,
  case
    when s.current_status = 'active' then 'active'
    when s.current_status in ('withdrawn', 'discontinued') then 'left'
    else 'inactive'
  end as status,
  s.phone,
  s.photo_url,
  s.created_at,
  s.updated_at
from public.students s
join lateral (
  select e.*
  from public.student_enrollments e
  join public.academic_years a on a.id = e.academic_year_id
  join public.semesters sn on sn.id = e.semester_id
  where e.student_id = s.id
  order by a.start_date desc, sn.number desc
  limit 1
) se on true
join public.academic_years ay on ay.id = s.admission_academic_year_id
join public.courses c on c.id = se.course_id
join public.semesters sem on sem.id = se.semester_id;

comment on view public.v_exam_students is
  'Legacy-shaped exam module student view (read-only compatibility).';

create or replace view public.v_faculty_workload
with (security_invoker = true)
as
select
  f.id as faculty_id,
  f.employee_id,
  f.first_name || ' ' || coalesce(f.middle_name || ' ', '') || f.last_name as full_name,
  d.name as department_name,
  count(distinct fsa.subject_offering_id) as offering_count,
  count(distinct ts.id) as timetable_slot_count
from public.faculty f
join public.departments d on d.id = f.department_id
left join public.faculty_subject_assignments fsa on fsa.faculty_id = f.id
left join public.timetable_entries ts on ts.faculty_id = f.id and ts.is_active
group by f.id, f.employee_id, f.first_name, f.middle_name, f.last_name, d.name;

create or replace view public.v_dashboard_counts
with (security_invoker = true)
as
select
  (select count(*) from public.students where current_status = 'active') as active_students,
  (select count(*) from public.students) as total_students,
  (select count(*) from public.faculty where status = 'active') as active_faculty,
  (select count(*) from public.departments) as departments,
  (select count(*) from public.courses) as courses,
  (select count(*) from public.subject_offerings) as subject_offerings,
  (select count(*) from public.examinations where status = 'published') as published_examinations,
  (select id from public.academic_years where is_active) as active_academic_year_id,
  (select name from public.academic_years where is_active) as active_academic_year;
