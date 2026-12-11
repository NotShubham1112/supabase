-- 001 constraints & invariants
begin;
create extension if not exists pgtap;

select plan(17);

-- duplicate identity ---------------------------------------------------------
select throws_ok(
  $$ insert into public.students (
       prn, first_name, last_name, admission_date,
       admission_academic_year_id, admission_department_id, admission_course_id)
     select prn, 'Clone', 'Student', current_date,
            admission_academic_year_id, admission_department_id, admission_course_id
     from public.students limit 1 $$,
  '23505', null,
  'duplicate PRN is rejected'
);

select throws_ok(
  $$ insert into public.student_enrollments (
       student_id, academic_year_id, semester_id, course_id, section_id, roll_number)
     select student_id, academic_year_id, semester_id, course_id, section_id, roll_number || '-X'
     from public.student_enrollments limit 1 $$,
  '23505', null,
  'duplicate student/semester enrollment is rejected'
);

select throws_ok(
  $$ insert into public.attendance_records (session_id, enrollment_id, student_id, semester_id, section_id, status)
     select session_id, enrollment_id, student_id, semester_id, section_id, status
     from public.attendance_records limit 1 $$,
  '23505', null,
  'duplicate attendance record is rejected'
);

select throws_ok(
  $$ insert into public.timetable_entries (
       academic_year_id, course_id, semester_id, section_id, subject_offering_id,
       faculty_id, classroom_id, day_of_week, slot_id)
     select academic_year_id, course_id, semester_id, section_id, subject_offering_id,
            faculty_id, classroom_id, day_of_week, slot_id
     from public.timetable_entries limit 1 $$,
  '23505', null,
  'timetable double-booking is rejected'
);

select throws_ok(
  $$ insert into public.examination_results (
       examination_subject_id, student_id, enrollment_id, semester_id)
     select examination_subject_id, student_id, enrollment_id, semester_id
     from public.examination_results limit 1 $$,
  '23505', null,
  'duplicate examination result is rejected'
);

-- fee ledger ----------------------------------------------------------------
select throws_ok(
  $$ insert into public.fee_payment_allocations (payment_id, student_fee_id, amount)
     select payment_id, student_fee_id, amount + 1
     from public.fee_payment_allocations limit 1 $$,
  'P0001', null,
  'over-allocation beyond the payment amount is rejected'
);

select throws_ok(
  $$ insert into public.fee_payment_allocations (payment_id, student_fee_id, amount)
     select p.id, a.id, 1
     from public.fee_payments p, public.student_fee_assignments a
     where p.student_id <> a.student_id limit 1 $$,
  '42501', null,
  'cross-student allocation is rejected'
);

select throws_ok(
  $$ update public.fee_payments set remarks = 'tamper' $$,
  '42501', null,
  'posted payments are immutable'
);

select throws_ok(
  $$ insert into public.student_fee_assignments (
       student_id, fee_structure_id, academic_year_id, semester_id,
       base_amount, concession_amount, final_amount)
     select student_id, fee_structure_id, academic_year_id, semester_id,
            base_amount, concession_amount, base_amount
     from public.student_fee_assignments where concession_amount > 0 limit 1 $$,
  '23514', null,
  'final amount must equal base minus concession'
);

select throws_ok(
  $$ insert into public.fee_installments (student_fee_id, installment_no, amount)
     select id, 99, final_amount + 500 from public.student_fee_assignments limit 1 $$,
  'P0001', null,
  'installments cannot exceed the assignment amount'
);

-- audit ---------------------------------------------------------------------
select throws_ok(
  $$ update public.activity_logs set action = action $$,
  '42501', null,
  'activity log is append-only'
);

-- derived values ------------------------------------------------------------
select is(
  (select count(*)::int from public.student_fee_assignments
   where final_amount <> base_amount - concession_amount),
  0,
  'no fee assignment violates base - concession = final'
);

select is(
  (select count(*)::int from public.v_student_fee_balances where balance_amount < 0),
  0,
  'no fee balance is negative'
);

select is(
  (select count(*)::int from public.student_enrollments e
   join public.semesters s on s.id = e.semester_id
   where e.course_id <> s.course_id),
  0,
  'enrollment course always matches its semester period'
);

-- import pipeline -----------------------------------------------------------
select lives_ok(
  $$ do $do$
     declare
       v_ay uuid := (select id from public.academic_years where is_active);
       v_batch uuid;
       v_created integer;
       v_again integer;
     begin
       select cs.course_id into v_batch from public.class_sections cs
       join public.semesters sem on sem.id = cs.semester_id
       where sem.academic_year_id = v_ay and sem.number = 1 limit 1;

       v_batch := public.create_student_import_batch(
         'pgtap-import.csv', v_ay,
         jsonb_build_array(jsonb_build_object(
           'prn', 'YBIT-TEST-0001',
           'first_name', 'Test',
           'last_name', 'Importer',
           'department_code', (select d.code from public.departments d
                               join public.courses c on c.department_id = d.id
                               where c.id = v_batch),
           'course_code', (select code from public.courses where id = v_batch),
           'semester_number', 1,
           'division', 'A',
           'roll_number', 'IMP-TEST-0001'
         ))
       );

       if public.validate_student_import(v_batch) <> 0 then
         raise exception 'import validation failed';
       end if;

       select created into v_created from public.commit_student_import(v_batch);
       if v_created <> 1 then
         raise exception 'expected one created student, got %', v_created;
       end if;

       select created into v_again from public.commit_student_import(v_batch);
       if v_again <> 0 then
         raise exception 're-commit must be a no-op, got %', v_again;
       end if;
     end;
     $do$ $$,
  'student import validates, commits once and is idempotent'
);

select is(
  (select count(*)::int from public.students where prn = 'YBIT-TEST-0001'),
  1,
  'imported PRN exists exactly once'
);

select is(
  (select count(*)::int from public.student_enrollments e
   join public.students s on s.id = e.student_id
   where s.prn = 'YBIT-TEST-0001'),
  1,
  'imported student has exactly one enrollment'
);

select * from finish();
rollback;
