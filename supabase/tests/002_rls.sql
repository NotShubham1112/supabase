-- 002 RLS / role isolation
begin;
create extension if not exists pgtap;

select plan(15);

select set_config('test.student', (select id::text from public.profiles where email = 'student@ybit.edu'), true);
select set_config('test.accountant', (select id::text from public.profiles where email = 'accounts@ybit.edu'), true);
select set_config('test.faculty', (select id::text from public.profiles where email = 'faculty@ybit.edu'), true);

-- student -------------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('test.student'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

select is((select count(*)::int from public.students), 1, 'student sees only their own student row');

select is(
  (select count(*)::int from public.guardians g
   where not exists (select 1 from public.students s where s.id = g.student_id)),
  0,
  'student cannot read guardians of other students'
);

select is((select count(*)::int from public.profiles), 1, 'student sees only their own profile');

select is(
  (select count(*)::int from public.user_roles where user_id <> auth.uid()),
  0,
  'student cannot read other users role assignments'
);

select throws_ok(
  $$ insert into public.students (prn, first_name, last_name, admission_date,
       admission_academic_year_id, admission_department_id, admission_course_id)
     select 'RLS-HACK-1', 'Bad', 'Actor', current_date,
            admission_academic_year_id, admission_department_id, admission_course_id
     from public.students limit 1 $$,
  '42501', null,
  'student cannot create students'
);

with u as (
  update public.students set current_status = 'inactive' returning 1
)
select is(
  (select count(*)::int from u),
  0,
  'student cannot change their own academic status'
);

select throws_ok(
  $$ insert into public.user_roles (user_id, role_id)
     select auth.uid(), id from public.roles where code = 'SUPER_ADMIN' $$,
  '42501', null,
  'student cannot grant themselves SUPER_ADMIN'
);

select is(
  (select count(*)::int from public.examination_results
   where status not in ('published', 'corrected')),
  0,
  'student sees only published/corrected results'
);

select is(
  (select count(*)::int from public.announcements where status = 'draft'),
  0,
  'student cannot see draft announcements'
);

reset role;

-- accountant ----------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('test.accountant'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

select ok((select count(*) from public.fee_payments) > 0, 'accountant can read the fee ledger');
select is((select count(*)::int from public.guardians), 0, 'accountant cannot read guardian data');
select ok((select count(*) from public.student_fee_assignments) > 0, 'accountant can read fee assignments');

reset role;

-- faculty -------------------------------------------------------------------
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('test.faculty'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

select is(
  (select count(*)::int from public.attendance_sessions s
   where not private.teaches_offering(s.subject_offering_id)),
  0,
  'faculty sees only attendance sessions for offerings they teach'
);

select is(
  (select count(*)::int from public.user_roles where user_id <> auth.uid()),
  0,
  'faculty cannot read other role assignments'
);

reset role;

-- anonymous -----------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
set local role anon;

select throws_ok(
  'select count(*) from public.students',
  '42501', null,
  'anon has no access to student data'
);

select * from finish();
rollback;
