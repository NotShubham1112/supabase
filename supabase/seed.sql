-- YBIT College ERP — deterministic synthetic seed
-- Run automatically by `supabase db reset`. Never contains real personal data.
set search_path = public, extensions;
set client_min_messages = warning;

select setseed(0.4242);

-- audit triggers are disabled for the bulk load only; they are re-enabled below
do $$
declare
  r record;
begin
  for r in
    select c.relname, t.tgname
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and t.tgname like 'audit_%'
  loop
    execute format('alter table public.%I disable trigger %I', r.relname, r.tgname);
  end loop;
end;
$$;

-- departments ---------------------------------------------------------------
insert into public.departments (code, name, short_name, email, phone) values
  ('CSE',  'Computer Science & Engineering',        'CSE',  'cse@ybit.edu',  '020-41001001'),
  ('ECE',  'Electronics & Communication',           'ECE',  'ece@ybit.edu',  '020-41001002'),
  ('ME',   'Mechanical Engineering',                'ME',   'me@ybit.edu',   '020-41001003'),
  ('CE',   'Civil Engineering',                      'CE',   'ce@ybit.edu',   '020-41001004'),
  ('EE',   'Electrical Engineering',                'EE',   'ee@ybit.edu',   '020-41001005'),
  ('AIDS', 'Artificial Intelligence & Data Science', 'AIDS', 'aids@ybit.edu', '020-41001006');

-- courses -------------------------------------------------------------------
insert into public.courses (department_id, code, name, degree_type, duration_years, total_semesters, intake_capacity)
select d.id, v.code, v.name, 'B.Tech', 4, 8, v.intake
from (values
  ('CSE',  'BT-CSE',  'B.Tech Computer Science & Engineering', 120),
  ('CSE',  'BT-AIML', 'B.Tech CSE (AI & Machine Learning)',     60),
  ('ECE',  'BT-ECE',  'B.Tech Electronics & Communication',     120),
  ('ECE',  'BT-VLSI', 'B.Tech Electronics (VLSI Design)',        60),
  ('ME',   'BT-MECH', 'B.Tech Mechanical Engineering',          120),
  ('ME',   'BT-ROBO', 'B.Tech Robotics & Automation',            60),
  ('CE',   'BT-CIVIL','B.Tech Civil Engineering',               120),
  ('EE',   'BT-ELEC', 'B.Tech Electrical Engineering',           60),
  ('AIDS', 'BT-DS',   'B.Tech Data Science',                     60),
  ('AIDS', 'BT-AI',   'B.Tech Artificial Intelligence',          60)
) as v(dept_code, code, name, intake)
join public.departments d on d.code = v.dept_code;

-- academic years (2022-23 .. 2026-27, last one active) -----------------------
insert into public.academic_years (name, start_date, end_date, is_active) values
  ('2022-23', '2022-07-01', '2023-06-30', false),
  ('2023-24', '2023-07-01', '2024-06-30', false),
  ('2024-25', '2024-07-01', '2025-06-30', false),
  ('2025-26', '2025-07-01', '2026-06-30', false),
  ('2026-27', '2026-07-01', '2027-06-30', true);

-- semester periods: 1..8 per course per academic year ------------------------
insert into public.semesters (academic_year_id, course_id, number, term, start_date, end_date, status)
select
  ay.id,
  c.id,
  n,
  case when n % 2 = 1 then 'odd'::public.semester_term else 'even'::public.semester_term end,
  case
    when n % 2 = 1 then ay.start_date
    else make_date(extract(year from ay.end_date)::int, 1, 1)
  end,
  case
    when n % 2 = 1 then make_date(extract(year from ay.start_date)::int, 12, 31)
    else ay.end_date
  end,
  case
    when ay.is_active and n % 2 = 1 then 'ongoing'::public.semester_status
    when ay.is_active then 'upcoming'::public.semester_status
    else 'completed'::public.semester_status
  end
from public.academic_years ay
cross join public.courses c
cross join generate_series(1, 8) n;

-- classrooms ----------------------------------------------------------------
insert into public.classrooms (code, name, building, floor, capacity, room_type)
select
  'R-' || (100 + n)::text,
  'Room ' || (100 + n)::text,
  'Main Building',
  ((n - 1) / 8) + 1,
  case when n % 5 = 0 then 120 else 60 end,
  case when n % 5 = 0 then 'seminar' else 'lecture' end
from generate_series(1, 20) n;

insert into public.classrooms (code, name, building, floor, capacity, room_type)
select
  'LAB-' || lpad(n::text, 2, '0'),
  'Laboratory ' || n,
  'Tech Block',
  1,
  40,
  'lab'
from generate_series(1, 8) n;

-- class sections: two divisions per course-semester --------------------------
insert into public.class_sections (academic_year_id, course_id, semester_id, division, strength)
select sem.academic_year_id, sem.course_id, sem.id, d.division, 18
from public.semesters sem
cross join (values ('A'), ('B')) as d(division);

-- students ------------------------------------------------------------------
with courses_ordered as (
  select id, code, department_id, row_number() over (order by code) - 1 as ci from public.courses
),
years_ordered as (
  select id, start_date, row_number() over (order by start_date) - 1 as yi
  from public.academic_years
),
input as (
  select gs - 1 as si from generate_series(1, 1800) gs
),
names as (
  select
    array['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Ayaan','Krishna','Ishaan',
          'Ananya','Diya','Aadhya','Saanvi','Myra','Anika','Ira','Riya','Aarohi','Kiara',
          'Rohan','Karan','Nikhil','Siddharth','Rahul','Meera','Neha','Pooja','Sneha','Tanvi'] as firsts,
    array['Sharma','Verma','Patel','Desai','Iyer','Nair','Menon','Reddy','Rao','Gupta',
          'Joshi','Kulkarni','Mehta','Shah','Singh','Yadav','Pillai','Bhat','Naik','Chavan',
          'Khan','Ansari','Das','Banerjee','Mishra','Tiwari','Chauhan','Jain','Sethi','Kapoor'] as lasts
)
insert into public.students (
  user_id, prn, first_name, middle_name, last_name, date_of_birth, gender,
  email, phone, admission_date, admission_academic_year_id,
  admission_department_id, admission_course_id, current_status
)
select
  null,
  'YBIT' || to_char(y.start_date, 'YYYY') || lpad(((i.si % 360) + 1)::text, 4, '0'),
  n.firsts[1 + (i.si * 7) % 30],
  case when i.si % 4 = 0 then n.firsts[1 + (i.si * 11) % 30] end,
  n.lasts[1 + (i.si * 13) % 30],
  date '2003-01-01' + ((i.si * 37) % 2400),
  case when i.si % 2 = 0 then 'male'::public.gender_type else 'female'::public.gender_type end,
  'ybit' || to_char(y.start_date, 'YYYY') || lpad(((i.si % 360) + 1)::text, 4, '0') || '@student.ybit.edu',
  '9' || lpad(((i.si * 7919) % 1000000000)::text, 9, '0'),
  y.start_date + 10,
  y.id,
  c.department_id,
  c.id,
  case
    when y.yi = 0 and (i.si % 10) < 8 then 'graduated'::public.student_status
    when y.yi = 0 and (i.si % 10) = 8 then 'withdrawn'::public.student_status
    when y.yi = 0 then 'discontinued'::public.student_status
    when (i.si % 37) = 0 then 'discontinued'::public.student_status
    when (i.si % 41) = 0 then 'withdrawn'::public.student_status
    else 'active'::public.student_status
  end
from input i
join years_ordered y on y.yi = i.si / 360
join courses_ordered c on c.ci = (i.si % 360) / 36
cross join names n;

-- addresses & guardians ------------------------------------------------------
insert into public.student_addresses (student_id, address_type, line1, city, district, state, postal_code, is_primary)
select
  s.id,
  'permanent',
  ((abs(hashtext(s.prn::text)) % 200) + 1)::text || ', YBIT Nagar',
  (array['Pune','Mumbai','Nashik','Nagpur','Aurangabad','Kolhapur'])[1 + abs(hashtext(s.prn::text) % 6)],
  (array['Pune','Mumbai','Nashik','Nagpur','Aurangabad','Kolhapur'])[1 + abs(hashtext(s.prn::text) % 6)],
  'Maharashtra',
  '41' || lpad(((abs(hashtext(s.prn::text)) % 9000) + 1000)::text, 5, '0'),
  true
from public.students s;

insert into public.guardians (student_id, relation, full_name, phone, occupation, is_primary)
select s.id, 'father', 'Mr. ' || s.last_name, s.phone, 'Business', true
from public.students s;

insert into public.guardians (student_id, relation, full_name, phone, occupation, is_primary)
select s.id, 'mother', 'Mrs. ' || s.last_name, s.phone, 'Homemaker', false
from public.students s
where abs(hashtext(s.prn::text || 'm') % 2) = 0;

-- faculty -------------------------------------------------------------------
with depts as (
  select id, row_number() over (order by code) - 1 as di, count(*) over () as dc from public.departments
),
nums as (select gs as n from generate_series(1, 72) gs),
names as (
  select
    array['Rajesh','Suresh','Anil','Vijay','Prakash','Sanjay','Deepak','Manoj','Ravi','Ashok',
          'Sunita','Kavita','Anjali','Shweta','Priya','Neeta','Vaishali','Rupali'] as firsts,
    array['Patil','Deshmukh','Jadhav','Shinde','Kulkarni','Bhosale','Gaikwad','More','Pawar','Chavan'] as lasts
)
insert into public.faculty (
  user_id, employee_id, first_name, middle_name, last_name, date_of_birth, gender,
  email, phone, department_id, designation, qualification, specialization,
  joining_date, employment_type, status
)
select
  null,
  'YBIT-F' || lpad(n.n::text, 3, '0'),
  nm.firsts[1 + (n.n * 3) % 18],
  null,
  nm.lasts[1 + (n.n * 5) % 10],
  date '1975-01-01' + ((n.n * 53) % 7000),
  case when n.n % 3 = 0 then 'female'::public.gender_type else 'male'::public.gender_type end,
  'faculty' || n.n || '@ybit.edu',
  '9' || lpad(((n.n * 6151) % 1000000000)::text, 9, '0'),
  d.id,
  case when n.n % 12 = 0 then 'Professor'
       when n.n % 12 < 4 then 'Associate Professor'
       else 'Assistant Professor' end,
  case when n.n % 3 = 0 then 'Ph.D.' else 'M.Tech' end,
  'Engineering',
  date '2014-06-01' + ((n.n * 97) % 2600),
  case when n.n % 9 = 0 then 'visiting'::public.employment_type else 'permanent'::public.employment_type end,
  case when n.n % 23 = 0 then 'on_leave'::public.faculty_status else 'active'::public.faculty_status end
from nums n
join depts d on d.di = (n.n - 1) % d.dc
cross join names nm;

insert into public.faculty_departments (faculty_id, department_id, is_primary)
select f.id, f.department_id, true from public.faculty f;

update public.departments d
set hod_faculty_id = (
  select f.id from public.faculty f
  where f.department_id = d.id
  order by f.employee_id
  limit 1
);

-- subjects & curriculum map --------------------------------------------------
with course_subjects_input as (
  select c.id as course_id, c.code as course_code, c.department_id, sem.n, k
  from public.courses c
  cross join generate_series(1, 8) sem(n)
  cross join generate_series(1, 4) k
),
pool as (
  select array[
    'Mathematics','Applied Physics','Programming Fundamentals','Data Structures',
    'Digital Logic','Computer Networks','Database Systems','Operating Systems',
    'Software Engineering','Machine Learning','Thermodynamics','Circuit Theory',
    'Structural Analysis','Power Systems','Business Analytics','Professional Ethics'
  ] as names
)
insert into public.subjects (code, name, department_id, credits, subject_type, theory_hours, practical_hours)
select
  i.course_code || '-' || lpad(i.n::text, 2, '0') || lpad(i.k::text, 2, '0'),
  p.names[1 + ((i.n * 3 + i.k) % 16)] || ' ' || i.n || '.' || i.k,
  i.department_id,
  case when i.k = 4 then 1.5 else 3.0 end,
  case when i.k = 4 then 'practical'::public.subject_type else 'theory'::public.subject_type end,
  case when i.k = 4 then 0 else 3 end,
  case when i.k = 4 then 2 else 0 end
from course_subjects_input i
cross join pool p;

insert into public.course_subjects (course_id, semester_number, subject_id, is_elective)
select c.id,
       (right(s.code::text, 4)::int / 100)::smallint,
       s.id,
       false
from public.subjects s
join public.courses c on s.code::text like c.code::text || '-%';

-- subject offerings for every academic year -----------------------------------
insert into public.subject_offerings (subject_id, course_id, semester_id, academic_year_id, coordinator_faculty_id)
select cs.subject_id, sem.course_id, sem.id, sem.academic_year_id, null
from public.semesters sem
join public.course_subjects cs
  on cs.course_id = sem.course_id and cs.semester_number = sem.number;

-- faculty teaching assignments (2 per offering) -------------------------------
with pool as (
  select f.id, f.department_id,
         row_number() over (partition by f.department_id order by f.employee_id) - 1 as fi,
         count(*) over (partition by f.department_id) as fc
  from public.faculty f
),
offer as (
  select so.id, sub.department_id,
         row_number() over (order by so.id) - 1 as oi
  from public.subject_offerings so
  join public.subjects sub on sub.id = so.subject_id
)
insert into public.faculty_subject_assignments (faculty_id, subject_offering_id, assignment_role)
select pool.id, offer.id, case g when 0 then 'primary' else 'assistant' end
from offer
join generate_series(0, 1) g on true
join pool on pool.department_id = offer.department_id and pool.fi = (offer.oi + g) % pool.fc;

-- timetable slots ------------------------------------------------------------
insert into public.timetable_slots (label, start_time, end_time, slot_order) values
  ('09:00-10:00', '09:00', '10:00', 1),
  ('10:00-11:00', '10:00', '11:00', 2),
  ('11:15-12:15', '11:15', '12:15', 3),
  ('13:00-14:00', '13:00', '14:00', 4),
  ('14:00-15:00', '14:00', '15:00', 5);

-- timetable for the active year's odd semesters (conflict-checked) ------------
do $$
declare
  rec record;
  d int;
  s int;
  room uuid;
  v_slot uuid;
  v_ay uuid := (select id from public.academic_years where is_active);
  v_taken boolean;
  v_placed boolean;
begin
  for rec in
    select cs.id as section_id, cs.course_id, cs.semester_id,
           so.id as offering_id,
           fsa.faculty_id,
           row_number() over (partition by cs.id order by so.id) as k
    from public.class_sections cs
    join public.semesters sem on sem.id = cs.semester_id
    join public.subject_offerings so
      on so.course_id = cs.course_id and so.semester_id = cs.semester_id
    join lateral (
      select faculty_id from public.faculty_subject_assignments
      where subject_offering_id = so.id and assignment_role = 'primary'
      limit 1
    ) fsa on true
    where sem.academic_year_id = v_ay and sem.term = 'odd'
  loop
    continue when rec.k > 3;
    v_placed := false;

    for d in 1..6 loop
      for s in 1..5 loop
        select id into v_slot from public.timetable_slots where slot_order = s;

        v_taken := exists (
          select 1 from public.timetable_entries
          where academic_year_id = v_ay and day_of_week = d and slot_id = v_slot
            and (section_id = rec.section_id or faculty_id = rec.faculty_id)
        );
        continue when v_taken;

        select c.id into room
        from public.classrooms c
        where c.status = 'active'
          and not exists (
            select 1 from public.timetable_entries t
            where t.academic_year_id = v_ay and t.day_of_week = d
              and t.slot_id = v_slot and t.classroom_id = c.id
          )
        order by c.code
        limit 1;
        continue when room is null;

        insert into public.timetable_entries (
          academic_year_id, course_id, semester_id, section_id,
          subject_offering_id, faculty_id, classroom_id, day_of_week, slot_id
        ) values (
          v_ay, rec.course_id, rec.semester_id, rec.section_id,
          rec.offering_id, rec.faculty_id, room, d, v_slot
        );
        v_placed := true;
        exit;
      end loop;
      exit when v_placed;
    end loop;
  end loop;
end;
$$;

-- enrollment history ---------------------------------------------------------
insert into public.student_enrollments (
  student_id, academic_year_id, semester_id, course_id, section_id,
  roll_number, status, enrolled_on
)
select
  s.id,
  sem.academic_year_id,
  sem.id,
  s.admission_course_id,
  cs.id,
  c.code || '-' || right(s.prn::text, 4),
  case
    when sem.academic_year_id <> (select id from public.academic_years where is_active) then 'completed'::public.enrollment_status
    when s.current_status <> 'active' then 'withdrawn'::public.enrollment_status
    else 'enrolled'::public.enrollment_status
  end,
  sem.start_date
from public.students s
join public.academic_years admission_year on admission_year.id = s.admission_academic_year_id
join public.courses c on c.id = s.admission_course_id
cross join lateral (
  select sem.*, ay.start_date as year_start,
         (select count(*) from public.academic_years y0
          where y0.start_date >= admission_year.start_date
            and y0.start_date < ay.start_date) as k
  from public.semesters sem
  join public.academic_years ay on ay.id = sem.academic_year_id
  where sem.course_id = s.admission_course_id
    and ay.start_date >= admission_year.start_date
    and ay.start_date <= (select start_date from public.academic_years where is_active)
) sem
join lateral (
  select id from public.class_sections cs
  where cs.semester_id = sem.id
    and cs.division = case when abs(hashtext(s.prn::text) % 2) = 0 then 'A' else 'B' end
  limit 1
) cs on true
where sem.number = 2 * sem.k + 1
   or (sem.number = 2 * sem.k + 2
       and sem.academic_year_id <> (select id from public.academic_years where is_active));

-- attendance: active year, odd semesters, 12 sessions per offering/section ----
insert into public.attendance_sessions (
  subject_offering_id, course_id, semester_id, academic_year_id, section_id,
  faculty_id, session_date, lecture_no, start_time, end_time, topic, status, submitted_at, locked_at
)
select
  so.id, cs.course_id, cs.semester_id, cs.academic_year_id, cs.id,
  fsa.faculty_id,
  date '2026-11-02' + (((g - 1) / 3) * 7 + ((g - 1) % 3)),
  g,
  '09:00', '10:00',
  'Lecture ' || g,
  'submitted',
  timestamptz '2026-11-02 10:00+05:30',
  timestamptz '2026-11-30 18:00+05:30'
from public.class_sections cs
join public.semesters sem on sem.id = cs.semester_id
join public.subject_offerings so
  on so.course_id = cs.course_id and so.semester_id = cs.semester_id
join lateral (
  select faculty_id from public.faculty_subject_assignments
  where subject_offering_id = so.id and assignment_role = 'primary'
  limit 1
) fsa on true
cross join generate_series(1, 12) g
where sem.academic_year_id = (select id from public.academic_years where is_active)
  and sem.term = 'odd';

insert into public.attendance_records (
  session_id, enrollment_id, student_id, semester_id, section_id, status
)
select
  sess.id, e.id, e.student_id, sess.semester_id, sess.section_id,
  case
    when h < 85 then 'present'::public.attendance_status
    when h < 93 then 'absent'::public.attendance_status
    when h < 97 then 'late'::public.attendance_status
    else 'excused'::public.attendance_status
  end
from public.attendance_sessions sess
join public.student_enrollments e
  on e.semester_id = sess.semester_id and e.section_id = sess.section_id
cross join lateral (
  select abs(hashtext(e.student_id::text || sess.id::text) % 100) as h
) hh
where sess.academic_year_id = (select id from public.academic_years where is_active);

-- grade bands ----------------------------------------------------------------
insert into public.grade_bands (grade, min_percentage, max_percentage, grade_point, is_pass) values
  ('O',  90, 100, 10, true),
  ('A+', 80, 89.99, 9, true),
  ('A',  70, 79.99, 8, true),
  ('B+', 60, 69.99, 7, true),
  ('B',  50, 59.99, 6, true),
  ('C',  40, 49.99, 5, true),
  ('F',   0, 39.99, 0, false);

-- examinations & results for 2025-26 -----------------------------------------
insert into public.examinations (
  name, exam_type, academic_year_id, course_id, semester_id,
  start_date, end_date, status, created_by
)
select
  'Semester Examination ' || ay.name || ' — Sem ' || sem.number,
  'semester',
  ay.id, sem.course_id, sem.id,
  sem.end_date - 14, sem.end_date - 4,
  'scheduled', null
from public.semesters sem
join public.academic_years ay on ay.id = sem.academic_year_id
where ay.name = '2025-26';

insert into public.examination_subjects (
  examination_id, subject_offering_id, course_id, semester_id, academic_year_id,
  exam_date, start_time, duration_minutes, max_marks, passing_marks,
  internal_max, external_max, practical_max
)
select
  e.id, so.id, e.course_id, e.semester_id, e.academic_year_id,
  e.start_date + (row_number() over (partition by e.id order by so.id))::int,
  '10:00', 180, 100, 40, 30, 70, 0
from public.examinations e
join public.subject_offerings so
  on so.course_id = e.course_id and so.semester_id = e.semester_id;

insert into public.examination_results (
  examination_subject_id, student_id, enrollment_id, semester_id,
  internal_marks, external_marks, practical_marks, is_absent
)
select
  es.id,
  en.student_id,
  en.id,
  en.semester_id,
  15 + abs(hashtext(en.student_id::text || es.id::text) % 16),
  25 + abs(hashtext(en.student_id::text || es.id::text || 'e') % 46),
  0,
  abs(hashtext(en.student_id::text || es.id::text || 'a') % 50) = 0
from public.examination_subjects es
join public.examinations e on e.id = es.examination_id
join public.student_enrollments en
  on en.semester_id = es.semester_id
 and en.course_id = es.course_id
where e.academic_year_id = (select id from public.academic_years where name = '2025-26');

select public.submit_exam_results(id) from public.examinations
where academic_year_id = (select id from public.academic_years where name = '2025-26');
select public.verify_exam_results(id) from public.examinations
where academic_year_id = (select id from public.academic_years where name = '2025-26');
select public.publish_exam_results(id) from public.examinations
where academic_year_id = (select id from public.academic_years where name = '2025-26');

-- fees -----------------------------------------------------------------------
insert into public.fee_heads (code, name, description) values
  ('TUITION', 'Tuition Fee', 'Per semester tuition'),
  ('DEVELOPMENT', 'Development Fee', 'Facilities and development'),
  ('EXAM', 'Examination Fee', 'Examination and evaluation'),
  ('LIBRARY', 'Library Fee', 'Library and digital resources');

insert into public.fee_structures (course_id, academic_year_id, semester_id, name, due_date)
select sem.course_id, sem.academic_year_id, sem.id,
       'Fee ' || ay.name || ' — Sem ' || sem.number,
       sem.start_date + 30
from public.semesters sem
join public.academic_years ay on ay.id = sem.academic_year_id;

insert into public.fee_structure_items (fee_structure_id, fee_head_id, amount)
select fs.id, fh.id,
  case fh.code
    when 'TUITION' then 45000 + (abs(hashtext(fs.id::text) % 6) * 2500)
    when 'DEVELOPMENT' then 12000
    when 'EXAM' then 2500
    else 1500
  end
from public.fee_structures fs
cross join public.fee_heads fh
where fh.code in ('TUITION', 'DEVELOPMENT', 'EXAM');

insert into public.concessions (student_id, academic_year_id, name, concession_type, value, reason, is_active, approved_at)
select s.id, ay.id, 'Merit Scholarship', 'percentage', 10, 'Top performer', true, now() - interval '30 days'
from public.students s
cross join public.academic_years ay
where ay.is_active
  and abs(hashtext(s.id::text || 'con') % 10) = 0;

insert into public.student_fee_assignments (
  student_id, fee_structure_id, academic_year_id, semester_id, concession_id,
  base_amount, concession_amount, final_amount, due_date, status
)
select
  en.student_id, fs.id, en.academic_year_id, en.semester_id, con.id,
  items.total,
  case when con.id is not null then round(items.total * 0.10, 2) else 0 end,
  items.total - case when con.id is not null then round(items.total * 0.10, 2) else 0 end,
  fs.due_date,
  'pending'
from public.student_enrollments en
join public.fee_structures fs
  on fs.semester_id = en.semester_id and fs.course_id = en.course_id
join lateral (
  select sum(amount) as total from public.fee_structure_items where fee_structure_id = fs.id
) items on true
left join public.concessions con
  on con.student_id = en.student_id and con.academic_year_id = en.academic_year_id
where items.total > 0;

insert into public.fee_installments (student_fee_id, installment_no, amount, due_date)
select a.id, g,
  case when g = 1 then round(a.final_amount / 2, 2)
       else a.final_amount - round(a.final_amount / 2, 2) end,
  a.due_date + ((g - 1) * 60)
from public.student_fee_assignments a
cross join generate_series(1, 2) g
where a.final_amount > 0;

insert into public.fee_payments (student_id, receipt_no, amount, payment_date, method, remarks)
select
  a.student_id,
  'RCPT-' || upper(replace(a.id::text, '-', '')),
  a.final_amount,
  date '2026-08-01' + (abs(hashtext(a.id::text) % 90)),
  case when abs(hashtext(a.id::text || 'm') % 4) = 0 then 'cash'::public.payment_method else 'upi'::public.payment_method end,
  'Seed payment'
from public.student_fee_assignments a
where a.academic_year_id = (select id from public.academic_years where is_active)
  and a.final_amount > 0
  and abs(hashtext(a.id::text || 'pay') % 10) < 6;

insert into public.fee_payment_allocations (payment_id, student_fee_id, amount)
select p.id, a.id, a.final_amount
from public.fee_payments p
join public.student_fee_assignments a
  on p.receipt_no = 'RCPT-' || upper(replace(a.id::text, '-', ''));

insert into public.fee_payment_reversals (payment_id, amount, reason)
select p.id, round(p.amount * 0.25, 2), 'Partial refund — seed'
from public.fee_payments p
where abs(hashtext(p.id::text || 'rev') % 10) = 0;

insert into public.fee_payment_reversal_allocations (reversal_id, allocation_id, amount)
select r.id, al.id, least(r.amount, al.amount)
from public.fee_payment_reversals r
join public.fee_payment_allocations al on al.payment_id = r.payment_id;

-- announcements -------------------------------------------------------------
insert into public.announcements (
  title, body, category, priority, status, publish_at, expires_at, author_id, is_pinned
)
select
  'Campus Announcement ' || n,
  'Synthetic announcement body for local development and UI testing. Item ' || n || '.',
  (array['general','academic','examination','fee','event'])[1 + (n % 5)]::public.announcement_category,
  (array['low','normal','high','urgent'])[1 + (n % 4)]::public.announcement_priority,
  case when n % 5 = 0 then 'draft'::public.announcement_status else 'published'::public.announcement_status end,
  now() - (n || ' days')::interval,
  now() + ((40 - (n % 20)) || ' days')::interval,
  null,
  n % 7 = 0
from generate_series(1, 30) n;

do $$
declare
  rec record;
  v_dept uuid;
  v_course uuid;
  v_role uuid;
begin
  for rec in
    select id, row_number() over (order by id) as rn
    from public.announcements
  loop
    if rec.rn % 4 = 0 then
      insert into public.announcement_targets (announcement_id, is_all) values (rec.id, true);
    elsif rec.rn % 4 = 1 then
      select id into v_dept from public.departments order by code offset (rec.rn % 6) limit 1;
      insert into public.announcement_targets (announcement_id, department_id) values (rec.id, v_dept);
    elsif rec.rn % 4 = 2 then
      select id into v_course from public.courses order by code offset (rec.rn % 10) limit 1;
      insert into public.announcement_targets (announcement_id, course_id) values (rec.id, v_course);
    else
      select id into v_role from public.roles where code = 'STUDENT';
      insert into public.announcement_targets (announcement_id, role_id) values (rec.id, v_role);
    end if;
  end loop;
end;
$$;

insert into public.announcement_reads (announcement_id, user_id)
select a.id, p.id
from public.announcements a
cross join public.profiles p
where a.status = 'published'
  and a.id in (select id from public.announcements order by publish_at desc limit 5)
on conflict do nothing;

-- documents (metadata only) --------------------------------------------------
insert into public.documents (
  title, file_name, storage_path, mime_type, size_bytes, category,
  owner_type, owner_id, student_id, uploaded_by
)
select
  'Student document ' || n,
  'doc-' || n || '.pdf',
  'student/' || s.id || '/doc-' || n || '.pdf',
  'application/pdf',
  100000 + n,
  (array['identity','academic','financial','certificate'])[1 + (n % 4)]::public.document_category,
  'student', s.id, s.id, null
from generate_series(1, 50) n
join lateral (
  select id from public.students order by prn offset (n * 13) limit 1
) s on true;

-- auth test users (password: Ybit@12345) -------------------------------------
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'superadmin@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Super Admin"}', now(), now()),
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'principal@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"The Principal"}', now(), now()),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'admin@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Administrator"}', now(), now()),
  ('00000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'faculty@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Faculty Member"}', now(), now()),
  ('00000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'accounts@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Accountant"}', now(), now()),
  ('00000000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'exams@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Examination Officer"}', now(), now()),
  ('00000000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'student@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Student One"}', now(), now()),
  ('00000000-0000-4000-8000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'student2@ybit.edu', extensions.crypt('Ybit@12345', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Student Two"}', now(), now());

insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@ybit.edu';

-- role assignments (keep multi-role support) ---------------------------------
insert into public.user_roles (user_id, role_id)
select p.id, r.id
from public.profiles p
join public.roles r on r.code = case p.email
  when 'superadmin@ybit.edu' then 'SUPER_ADMIN'
  when 'principal@ybit.edu' then 'PRINCIPAL'
  when 'admin@ybit.edu' then 'ADMINISTRATOR'
  when 'faculty@ybit.edu' then 'FACULTY'
  when 'accounts@ybit.edu' then 'ACCOUNTANT'
  when 'exams@ybit.edu' then 'EXAMINATION_OFFICER'
  else 'STUDENT'
end
where p.email like '%@ybit.edu'
on conflict (user_id, role_id) do nothing;

delete from public.user_roles ur
using public.profiles p, public.roles r
where ur.user_id = p.id and ur.role_id = r.id
  and r.code = 'STUDENT'
  and p.email in ('superadmin@ybit.edu','principal@ybit.edu','admin@ybit.edu','faculty@ybit.edu','accounts@ybit.edu','exams@ybit.edu');

update public.students s
set user_id = p.id
from public.profiles p
where p.email = 'student@ybit.edu'
  and s.prn = (select prn from public.students order by prn limit 1);

update public.students s
set user_id = p.id
from public.profiles p
where p.email = 'student2@ybit.edu'
  and s.prn = (select prn from public.students order by prn offset 1 limit 1);

update public.faculty f
set user_id = p.id
from public.profiles p
where p.email = 'faculty@ybit.edu'
  and f.employee_id = (select employee_id from public.faculty order by employee_id limit 1);

-- re-enable audit triggers and record a small realistic history --------------
do $$
declare
  r record;
begin
  for r in
    select c.relname, t.tgname
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and t.tgname like 'audit_%'
  loop
    execute format('alter table public.%I enable trigger %I', r.relname, r.tgname);
  end loop;
end;
$$;

insert into public.activity_logs (actor_id, actor_roles, action, entity_type, entity_id, before_data, after_data)
select
  (select id from public.profiles where email = 'superadmin@ybit.edu'),
  'SUPER_ADMIN',
  'update',
  'students',
  s.id,
  jsonb_build_object('current_status', 'active'),
  jsonb_build_object('current_status', s.current_status)
from public.students s
order by s.prn
limit 20;

analyze;
