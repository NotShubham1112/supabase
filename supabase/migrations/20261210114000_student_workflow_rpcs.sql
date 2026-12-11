-- 14 student workflow RPCs: atomic create/promote/transfer
set search_path = public, extensions;

create or replace function public.create_student_with_enrollment(
  p_student jsonb,
  p_address jsonb default null,
  p_guardian jsonb default null,
  p_enrollment jsonb default null
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_student_id uuid;
  v_prn text := nullif(btrim(p_student ->> 'prn'), '');
  v_roll text;
  v_course_id uuid;
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not private.is_admin() then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;

  if p_student is null or jsonb_typeof(p_student) <> 'object' then
    raise exception 'p_student must be a JSON object';
  end if;
  if v_prn is null then
    raise exception 'prn is required';
  end if;

  insert into public.students (
    prn,
    first_name,
    middle_name,
    last_name,
    date_of_birth,
    gender,
    blood_group,
    email,
    phone,
    alternate_phone,
    photo_url,
    admission_date,
    admission_academic_year_id,
    admission_department_id,
    admission_course_id,
    current_status
  ) values (
    v_prn,
    nullif(btrim(p_student ->> 'first_name'), ''),
    nullif(btrim(p_student ->> 'middle_name'), ''),
    nullif(btrim(p_student ->> 'last_name'), ''),
    nullif(btrim(p_student ->> 'date_of_birth'), '')::date,
    nullif(btrim(p_student ->> 'gender'), '')::public.gender_type,
    nullif(btrim(p_student ->> 'blood_group'), ''),
    nullif(btrim(p_student ->> 'email'), ''),
    nullif(btrim(p_student ->> 'phone'), ''),
    nullif(btrim(p_student ->> 'alternate_phone'), ''),
    nullif(btrim(p_student ->> 'photo_url'), ''),
    nullif(btrim(p_student ->> 'admission_date'), '')::date,
    nullif(btrim(p_student ->> 'admission_academic_year_id'), '')::uuid,
    nullif(btrim(p_student ->> 'admission_department_id'), '')::uuid,
    nullif(btrim(p_student ->> 'admission_course_id'), '')::uuid,
    coalesce(nullif(btrim(p_student ->> 'current_status'), '')::public.student_status, 'active'::public.student_status)
  )
  returning id into v_student_id;

  if p_address is not null
     and jsonb_typeof(p_address) = 'object'
     and nullif(btrim(p_address ->> 'line1'), '') is not null
     and nullif(btrim(p_address ->> 'city'), '') is not null
     and nullif(btrim(p_address ->> 'state'), '') is not null
     and nullif(btrim(p_address ->> 'address_type'), '') is not null then
    insert into public.student_addresses (
      student_id, address_type, line1, line2, city, district, state, postal_code, country, is_primary
    ) values (
      v_student_id,
      (p_address ->> 'address_type')::public.address_type,
      btrim(p_address ->> 'line1'),
      nullif(btrim(p_address ->> 'line2'), ''),
      btrim(p_address ->> 'city'),
      nullif(btrim(p_address ->> 'district'), ''),
      btrim(p_address ->> 'state'),
      nullif(btrim(p_address ->> 'postal_code'), ''),
      coalesce(nullif(btrim(p_address ->> 'country'), ''), 'India'),
      coalesce((p_address ->> 'is_primary')::boolean, false)
    );
  end if;

  if p_guardian is not null
     and jsonb_typeof(p_guardian) = 'object'
     and nullif(btrim(p_guardian ->> 'full_name'), '') is not null
     and nullif(btrim(p_guardian ->> 'phone'), '') is not null
     and nullif(btrim(p_guardian ->> 'relation'), '') is not null then
    insert into public.guardians (
      student_id, relation, full_name, phone, email, occupation, annual_income, is_primary
    ) values (
      v_student_id,
      (p_guardian ->> 'relation')::public.guardian_relation,
      btrim(p_guardian ->> 'full_name'),
      btrim(p_guardian ->> 'phone'),
      nullif(btrim(p_guardian ->> 'email'), ''),
      nullif(btrim(p_guardian ->> 'occupation'), ''),
      nullif(btrim(p_guardian ->> 'annual_income'), '')::numeric,
      coalesce((p_guardian ->> 'is_primary')::boolean, true)
    );
  end if;

  if p_enrollment is not null
     and jsonb_typeof(p_enrollment) = 'object'
     and nullif(btrim(p_enrollment ->> 'semester_id'), '') is not null
     and nullif(btrim(p_enrollment ->> 'section_id'), '') is not null then
    v_roll := coalesce(nullif(btrim(p_enrollment ->> 'roll_number'), ''), v_prn);
    v_course_id := coalesce(
      nullif(btrim(p_enrollment ->> 'course_id'), '')::uuid,
      nullif(btrim(p_student ->> 'admission_course_id'), '')::uuid
    );

    insert into public.student_enrollments (
      student_id,
      academic_year_id,
      semester_id,
      course_id,
      section_id,
      roll_number,
      status,
      enrolled_on,
      remarks
    ) values (
      v_student_id,
      coalesce(
        nullif(btrim(p_enrollment ->> 'academic_year_id'), '')::uuid,
        nullif(btrim(p_student ->> 'admission_academic_year_id'), '')::uuid
      ),
      (p_enrollment ->> 'semester_id')::uuid,
      v_course_id,
      (p_enrollment ->> 'section_id')::uuid,
      v_roll,
      coalesce(nullif(btrim(p_enrollment ->> 'status'), '')::public.enrollment_status, 'enrolled'::public.enrollment_status),
      coalesce(nullif(btrim(p_enrollment ->> 'enrolled_on'), '')::date, current_date),
      nullif(btrim(p_enrollment ->> 'remarks'), '')
    );
  end if;

  return v_student_id;
end;
$$;

create or replace function public.promote_student(
  p_student_id uuid,
  p_academic_year_id uuid,
  p_semester_id uuid,
  p_section_id uuid,
  p_roll_number text,
  p_remarks text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_current public.student_enrollments%rowtype;
  v_semester record;
  v_section record;
  v_new_id uuid;
  v_roll text := nullif(btrim(p_roll_number), '');
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not private.is_admin() then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;

  if p_student_id is null then
    raise exception 'p_student_id is required';
  end if;
  if v_roll is null then
    raise exception 'p_roll_number is required';
  end if;

  perform 1 from public.students s where s.id = p_student_id for update;
  if not found then
    raise exception 'Student % not found', p_student_id;
  end if;

  select e.*
    into v_current
  from public.student_enrollments e
  join public.academic_years ay on ay.id = e.academic_year_id
  join public.semesters sem on sem.id = e.semester_id
  where e.student_id = p_student_id
  order by ay.start_date desc, sem.number desc, e.created_at desc, e.id desc
  limit 1
  for update of e;

  select s.id, s.course_id, s.academic_year_id
    into v_semester
  from public.semesters s
  where s.id = p_semester_id;

  if not found then
    raise exception 'Semester % not found', p_semester_id;
  end if;
  if p_academic_year_id is not null and v_semester.academic_year_id <> p_academic_year_id then
    raise exception 'Semester % does not belong to academic year %', p_semester_id, p_academic_year_id;
  end if;

  select cs.id, cs.course_id, cs.semester_id
    into v_section
  from public.class_sections cs
  where cs.id = p_section_id;

  if not found then
    raise exception 'Section % not found', p_section_id;
  end if;
  if v_section.semester_id <> p_semester_id or v_section.course_id <> v_semester.course_id then
    raise exception 'Section % does not belong to semester %', p_section_id, p_semester_id;
  end if;

  if v_current.id is not null then
    update public.student_enrollments
       set status = 'promoted'::public.enrollment_status,
           remarks = coalesce(nullif(btrim(p_remarks), ''), remarks)
     where id = v_current.id;
  end if;

  insert into public.student_enrollments (
    student_id,
    academic_year_id,
    semester_id,
    course_id,
    section_id,
    roll_number,
    status,
    enrolled_on,
    promoted_from_id,
    remarks
  ) values (
    p_student_id,
    v_semester.academic_year_id,
    p_semester_id,
    v_semester.course_id,
    p_section_id,
    v_roll,
    'enrolled'::public.enrollment_status,
    current_date,
    v_current.id,
    nullif(btrim(p_remarks), '')
  )
  returning id into v_new_id;

  update public.students
     set current_status = 'active'::public.student_status
   where id = p_student_id
     and current_status not in ('graduated'::public.student_status, 'withdrawn'::public.student_status);

  return v_new_id;
end;
$$;

create or replace function public.transfer_student(
  p_student_id uuid,
  p_academic_year_id uuid,
  p_semester_id uuid,
  p_section_id uuid,
  p_roll_number text,
  p_course_id uuid,
  p_remarks text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_current public.student_enrollments%rowtype;
  v_semester record;
  v_section record;
  v_new_id uuid;
  v_roll text := nullif(btrim(p_roll_number), '');
begin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not private.is_admin() then
    raise exception 'Administrator role required' using errcode = '42501';
  end if;

  if p_student_id is null then
    raise exception 'p_student_id is required';
  end if;
  if p_course_id is null then
    raise exception 'p_course_id is required';
  end if;
  if v_roll is null then
    raise exception 'p_roll_number is required';
  end if;

  perform 1 from public.students s where s.id = p_student_id for update;
  if not found then
    raise exception 'Student % not found', p_student_id;
  end if;

  select e.*
    into v_current
  from public.student_enrollments e
  join public.academic_years ay on ay.id = e.academic_year_id
  join public.semesters sem on sem.id = e.semester_id
  where e.student_id = p_student_id
  order by ay.start_date desc, sem.number desc, e.created_at desc, e.id desc
  limit 1
  for update of e;

  select s.id, s.course_id, s.academic_year_id
    into v_semester
  from public.semesters s
  where s.id = p_semester_id;

  if not found then
    raise exception 'Semester % not found', p_semester_id;
  end if;
  if v_semester.course_id <> p_course_id then
    raise exception 'Semester % does not belong to course %', p_semester_id, p_course_id;
  end if;
  if p_academic_year_id is not null and v_semester.academic_year_id <> p_academic_year_id then
    raise exception 'Semester % does not belong to academic year %', p_semester_id, p_academic_year_id;
  end if;

  select cs.id, cs.course_id, cs.semester_id
    into v_section
  from public.class_sections cs
  where cs.id = p_section_id;

  if not found then
    raise exception 'Section % not found', p_section_id;
  end if;
  if v_section.semester_id <> p_semester_id or v_section.course_id <> p_course_id then
    raise exception 'Section % does not belong to semester/course %', p_section_id, p_course_id;
  end if;

  if v_current.id is not null then
    update public.student_enrollments
       set status = 'completed'::public.enrollment_status,
           remarks = coalesce(nullif(btrim(p_remarks), ''), remarks)
     where id = v_current.id;
  end if;

  insert into public.student_enrollments (
    student_id,
    academic_year_id,
    semester_id,
    course_id,
    section_id,
    roll_number,
    status,
    enrolled_on,
    promoted_from_id,
    remarks
  ) values (
    p_student_id,
    v_semester.academic_year_id,
    p_semester_id,
    p_course_id,
    p_section_id,
    v_roll,
    'enrolled'::public.enrollment_status,
    current_date,
    v_current.id,
    nullif(btrim(p_remarks), '')
  )
  returning id into v_new_id;

  update public.students
     set current_status = 'active'::public.student_status
   where id = p_student_id
     and current_status not in ('graduated'::public.student_status, 'withdrawn'::public.student_status);

  return v_new_id;
end;
$$;

revoke execute on function public.create_student_with_enrollment(jsonb, jsonb, jsonb, jsonb) from public, anon;
revoke execute on function public.promote_student(uuid, uuid, uuid, uuid, text, text) from public, anon;
revoke execute on function public.transfer_student(uuid, uuid, uuid, uuid, text, uuid, text) from public, anon;

grant execute on function public.create_student_with_enrollment(jsonb, jsonb, jsonb, jsonb) to authenticated, service_role;
grant execute on function public.promote_student(uuid, uuid, uuid, uuid, text, text) to authenticated, service_role;
grant execute on function public.transfer_student(uuid, uuid, uuid, uuid, text, uuid, text) to authenticated, service_role;
