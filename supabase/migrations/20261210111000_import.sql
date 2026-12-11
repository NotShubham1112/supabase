-- 12 import pipeline: staging batches, validation, transactional commit
set search_path = public, extensions;

create table staging.student_import_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  academic_year_id uuid not null references public.academic_years (id) on delete restrict,
  status public.import_status not null default 'pending',
  total_rows integer not null default 0,
  valid_rows integer not null default 0,
  error_rows integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  validated_at timestamptz,
  committed_at timestamptz,
  notes text
);

create table staging.student_import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references staging.student_import_batches (id) on delete cascade,
  row_number integer not null,
  raw_data jsonb not null,
  prn text,
  first_name text,
  middle_name text,
  last_name text,
  date_of_birth date,
  gender text,
  email text,
  phone text,
  department_code text,
  course_code text,
  semester_number smallint,
  division text,
  roll_number text,
  is_valid boolean,
  error_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (batch_id, row_number)
);

create index student_import_rows_batch_idx on staging.student_import_rows (batch_id);
create index student_import_rows_prn_idx on staging.student_import_rows (prn);

create table staging.import_errors (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references staging.student_import_batches (id) on delete cascade,
  row_id uuid references staging.student_import_rows (id) on delete cascade,
  field_name text,
  message text not null,
  created_at timestamptz not null default now()
);

create index import_errors_batch_idx on staging.import_errors (batch_id);

-- helpers --------------------------------------------------------------------
create or replace function private.assert_import_staff()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(current_setting('request.jwt.claims', true), '') = '' then
    return;
  end if;
  if not private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR']) then
    raise exception 'Administrator role required for student import' using errcode = '42501';
  end if;
end;
$$;

-- create batch + rows --------------------------------------------------------
create or replace function public.create_student_import_batch(
  p_file_name text,
  p_academic_year_id uuid,
  p_rows jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_batch_id uuid;
  v_row jsonb;
  v_idx integer := 0;
begin
  perform private.assert_import_staff();

  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows must be a JSON array';
  end if;

  insert into staging.student_import_batches (file_name, academic_year_id, status, created_by)
  values (p_file_name, p_academic_year_id, 'pending', auth.uid())
  returning id into v_batch_id;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_idx := v_idx + 1;
    insert into staging.student_import_rows (
      batch_id, row_number, raw_data, prn, first_name, middle_name, last_name,
      date_of_birth, gender, email, phone, department_code, course_code,
      semester_number, division, roll_number
    ) values (
      v_batch_id, v_idx, v_row,
      nullif(btrim(v_row ->> 'prn'), ''),
      nullif(btrim(v_row ->> 'first_name'), ''),
      nullif(btrim(v_row ->> 'middle_name'), ''),
      nullif(btrim(v_row ->> 'last_name'), ''),
      nullif(v_row ->> 'date_of_birth', '')::date,
      nullif(btrim(v_row ->> 'gender'), ''),
      nullif(btrim(v_row ->> 'email'), ''),
      nullif(btrim(v_row ->> 'phone'), ''),
      nullif(btrim(v_row ->> 'department_code'), ''),
      nullif(btrim(v_row ->> 'course_code'), ''),
      nullif(v_row ->> 'semester_number', '')::smallint,
      nullif(btrim(v_row ->> 'division'), ''),
      nullif(btrim(v_row ->> 'roll_number'), '')
    );
  end loop;

  update staging.student_import_batches
     set total_rows = v_idx
   where id = v_batch_id;

  return v_batch_id;
end;
$$;

-- validation -----------------------------------------------------------------
create or replace function public.validate_student_import(p_batch_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_batch staging.student_import_batches%rowtype;
  v_row staging.student_import_rows%rowtype;
  v_errors integer := 0;
  v_row_errors integer := 0;
  v_course_id uuid;
  v_dept_id uuid;
  v_semester_id uuid;
  v_section_id uuid;
begin
  perform private.assert_import_staff();
  perform pg_advisory_xact_lock(hashtext('student_import:' || p_batch_id::text));

  select * into v_batch
  from staging.student_import_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Import batch % not found', p_batch_id;
  end if;
  if v_batch.status = 'committed' then
    raise exception 'Import batch % is already committed', p_batch_id;
  end if;

  update staging.student_import_batches set status = 'validating' where id = p_batch_id;
  delete from staging.import_errors where batch_id = p_batch_id;

  for v_row in
    select * from staging.student_import_rows
    where batch_id = p_batch_id
    order by row_number
  loop
    v_row_errors := 0;
    v_dept_id := null;
    v_course_id := null;
    v_semester_id := null;
    v_section_id := null;

    if v_row.prn is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'prn', 'PRN is required');
      v_row_errors := v_row_errors + 1;
    elsif (select count(*) from staging.student_import_rows r
           where r.batch_id = p_batch_id and r.prn = v_row.prn) > 1 then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'prn', 'Duplicate PRN within this batch');
      v_row_errors := v_row_errors + 1;
    elsif exists (select 1 from public.students s where s.prn = v_row.prn) then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'prn', 'PRN already exists in students');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_row.first_name is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'first_name', 'First name is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_row.last_name is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'last_name', 'Last name is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_row.roll_number is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'roll_number', 'Roll number is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_row.department_code is not null then
      select id into v_dept_id from public.departments where code = v_row.department_code;
      if v_dept_id is null then
        insert into staging.import_errors (batch_id, row_id, field_name, message)
        values (p_batch_id, v_row.id, 'department_code',
                format('Unknown department code %s', v_row.department_code));
        v_row_errors := v_row_errors + 1;
      end if;
    else
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'department_code', 'Department code is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_row.course_code is not null then
      select id into v_course_id
      from public.courses
      where code = v_row.course_code
        and (v_dept_id is null or department_id = v_dept_id);
      if v_course_id is null then
        insert into staging.import_errors (batch_id, row_id, field_name, message)
        values (p_batch_id, v_row.id, 'course_code',
                format('Unknown course code %s for this department', v_row.course_code));
        v_row_errors := v_row_errors + 1;
      end if;
    else
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'course_code', 'Course code is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_course_id is not null and v_row.semester_number is not null then
      select id into v_semester_id
      from public.semesters
      where academic_year_id = v_batch.academic_year_id
        and course_id = v_course_id
        and number = v_row.semester_number;
      if v_semester_id is null then
        insert into staging.import_errors (batch_id, row_id, field_name, message)
        values (p_batch_id, v_row.id, 'semester_number',
                'No matching semester period for this academic year and course');
        v_row_errors := v_row_errors + 1;
      end if;
    elsif v_row.semester_number is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'semester_number', 'Semester number is required');
      v_row_errors := v_row_errors + 1;
    end if;

    if v_semester_id is not null and v_row.division is not null then
      select id into v_section_id
      from public.class_sections
      where semester_id = v_semester_id
        and course_id = v_course_id
        and division = v_row.division;
      if v_section_id is null then
        insert into staging.import_errors (batch_id, row_id, field_name, message)
        values (p_batch_id, v_row.id, 'division',
                'No class section exists for this course, semester and division');
        v_row_errors := v_row_errors + 1;
      end if;
    elsif v_row.division is null then
      insert into staging.import_errors (batch_id, row_id, field_name, message)
      values (p_batch_id, v_row.id, 'division', 'Division is required');
      v_row_errors := v_row_errors + 1;
    end if;

    update staging.student_import_rows
       set is_valid = (v_row_errors = 0), error_count = v_row_errors
     where id = v_row.id;

    v_errors := v_errors + v_row_errors;
  end loop;

  update staging.student_import_batches
     set status = (case when v_errors = 0 then 'validated' else 'failed' end)::public.import_status,
         valid_rows = (select count(*) from staging.student_import_rows where batch_id = p_batch_id and is_valid),
         error_rows = (select count(distinct row_id) from staging.import_errors where batch_id = p_batch_id),
         validated_at = now()
   where id = p_batch_id;

  return v_errors;
end;
$$;

-- commit ---------------------------------------------------------------------
create or replace function public.commit_student_import(p_batch_id uuid)
returns table (created integer, skipped integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_batch staging.student_import_batches%rowtype;
  v_row staging.student_import_rows%rowtype;
  v_dept_id uuid;
  v_course_id uuid;
  v_semester_id uuid;
  v_section_id uuid;
  v_student_id uuid;
  v_created integer := 0;
  v_skipped integer := 0;
begin
  perform private.assert_import_staff();
  perform pg_advisory_xact_lock(hashtext('student_import:' || p_batch_id::text));

  select * into v_batch
  from staging.student_import_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Import batch % not found', p_batch_id;
  end if;
  if v_batch.status = 'committed' then
    created := 0;
    skipped := v_batch.valid_rows;
    return next;
    return;
  end if;
  if v_batch.status <> 'validated' then
    raise exception 'Import batch % must be validated before commit (status: %)', p_batch_id, v_batch.status;
  end if;

  update staging.student_import_batches set status = 'committing' where id = p_batch_id;

  for v_row in
    select * from staging.student_import_rows
    where batch_id = p_batch_id and is_valid
    order by row_number
  loop
    select id into v_dept_id from public.departments where code = v_row.department_code;
    select id into v_course_id from public.courses where code = v_row.course_code;
    select id into v_semester_id
    from public.semesters
    where academic_year_id = v_batch.academic_year_id
      and course_id = v_course_id
      and number = v_row.semester_number;
    select id into v_section_id
    from public.class_sections
    where semester_id = v_semester_id
      and course_id = v_course_id
      and division = v_row.division;

    insert into public.students (
      prn, first_name, middle_name, last_name, date_of_birth, gender, email, phone,
      admission_date, admission_academic_year_id, admission_department_id, admission_course_id
    ) values (
      v_row.prn, v_row.first_name, v_row.middle_name, v_row.last_name, v_row.date_of_birth,
      nullif(v_row.gender, '')::public.gender_type, v_row.email, v_row.phone,
      current_date, v_batch.academic_year_id, v_dept_id, v_course_id
    )
    on conflict (prn) do nothing
    returning id into v_student_id;

    if v_student_id is null then
      v_skipped := v_skipped + 1;
    else
      insert into public.student_enrollments (
        student_id, academic_year_id, semester_id, course_id, section_id, roll_number
      ) values (
        v_student_id, v_batch.academic_year_id, v_semester_id, v_course_id,
        v_section_id, v_row.roll_number
      )
      on conflict (student_id, semester_id) do nothing;
      v_created := v_created + 1;
    end if;

    v_student_id := null;
  end loop;

  update staging.student_import_batches
     set status = 'committed',
         committed_at = now(),
         valid_rows = v_created,
         error_rows = (select count(*) from staging.import_errors where batch_id = p_batch_id)
   where id = p_batch_id;

  created := v_created;
  skipped := v_skipped;
  return next;
end;
$$;

revoke execute on function public.create_student_import_batch(text, uuid, jsonb) from public, anon;
revoke execute on function public.validate_student_import(uuid) from public, anon;
revoke execute on function public.commit_student_import(uuid) from public, anon;
grant execute on function public.create_student_import_batch(text, uuid, jsonb) to authenticated, service_role;
grant execute on function public.validate_student_import(uuid) to authenticated, service_role;
grant execute on function public.commit_student_import(uuid) to authenticated, service_role;
