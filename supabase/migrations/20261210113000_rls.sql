-- 14 RLS, grants, storage policies, remaining indexes
set search_path = public, extensions;

-- helper functions used by policies ------------------------------------------
create or replace function private.teaches_offering(p_offering_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.faculty_subject_assignments fsa
    join public.faculty f on f.id = fsa.faculty_id
    where fsa.subject_offering_id = p_offering_id
      and f.user_id = auth.uid()
  );
$$;

create or replace function private.faculty_teaches_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.student_enrollments se
    join public.subject_offerings so
      on so.semester_id = se.semester_id and so.course_id = se.course_id
    join public.faculty_subject_assignments fsa on fsa.subject_offering_id = so.id
    join public.faculty f on f.id = fsa.faculty_id
    where se.student_id = p_student_id
      and f.user_id = auth.uid()
  );
$$;

create or replace function private.student_accessible(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL', 'ACCOUNTANT', 'EXAMINATION_OFFICER'])
      or exists (select 1 from public.students s where s.id = p_student_id and s.user_id = auth.uid())
      or private.faculty_teaches_student(p_student_id);
$$;

create or replace function private.student_in_section(p_section_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.student_enrollments se
    where se.section_id = p_section_id
      and se.student_id = private.current_student_id()
  );
$$;

create or replace function private.teaches_exam_subject(p_exam_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.examination_subjects es
    join public.faculty_subject_assignments fsa on fsa.subject_offering_id = es.subject_offering_id
    join public.faculty f on f.id = fsa.faculty_id
    where es.id = p_exam_subject_id
      and f.user_id = auth.uid()
  );
$$;

create or replace function private.exam_published(p_examination_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.examinations e
    where e.id = p_examination_id and e.status = 'published'
  );
$$;

revoke execute on function private.teaches_offering(uuid) from public, anon;
revoke execute on function private.faculty_teaches_student(uuid) from public, anon;
revoke execute on function private.student_accessible(uuid) from public, anon;
revoke execute on function private.student_in_section(uuid) from public, anon;
revoke execute on function private.teaches_exam_subject(uuid) from public, anon;
revoke execute on function private.exam_published(uuid) from public, anon;
grant execute on function private.teaches_offering(uuid) to authenticated, service_role;
grant execute on function private.faculty_teaches_student(uuid) to authenticated, service_role;
grant execute on function private.student_accessible(uuid) to authenticated, service_role;
grant execute on function private.student_in_section(uuid) to authenticated, service_role;
grant execute on function private.teaches_exam_subject(uuid) to authenticated, service_role;
grant execute on function private.exam_published(uuid) to authenticated, service_role;

-- enable RLS everywhere ------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename from pg_tables
    where schemaname in ('public', 'staging')
  loop
    execute format('alter table %I.%I enable row level security', r.schemaname, r.tablename);
  end loop;
end;
$$;

-- grants ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
grant select on all tables in schema public to authenticated, service_role;
grant insert, update, delete on
  public.profiles,
  public.roles,
  public.user_roles,
  public.departments,
  public.courses,
  public.academic_years,
  public.semesters,
  public.classrooms,
  public.subjects,
  public.course_subjects,
  public.class_sections,
  public.students,
  public.student_addresses,
  public.guardians,
  public.faculty,
  public.faculty_departments,
  public.student_enrollments,
  public.subject_offerings,
  public.faculty_subject_assignments,
  public.timetable_slots,
  public.timetable_entries,
  public.attendance_sessions,
  public.attendance_records,
  public.grade_bands,
  public.examinations,
  public.examination_subjects,
  public.examination_results,
  public.examination_result_corrections,
  public.fee_heads,
  public.fee_structures,
  public.fee_structure_items,
  public.concessions,
  public.student_fee_assignments,
  public.fee_installments,
  public.announcements,
  public.announcement_targets,
  public.announcement_reads,
  public.documents
to authenticated;

revoke all on all tables in schema public from anon;
revoke all on all tables in schema staging from anon, authenticated;

-- identity -------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']) or private.has_any_staff_role());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or private.is_admin())
  with check (id = auth.uid() or private.is_admin());
create policy profiles_insert on public.profiles for insert to authenticated
  with check (private.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (private.is_admin());

create policy roles_select on public.roles for select to authenticated using (true);
create policy roles_write_ins on public.roles for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN']));
create policy roles_write_upd on public.roles for update to authenticated
  using (private.has_role(array['SUPER_ADMIN']))
  with check (private.has_role(array['SUPER_ADMIN']));
create policy roles_write_del on public.roles for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN']));

create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy user_roles_ins on public.user_roles for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN']));
create policy user_roles_upd on public.user_roles for update to authenticated
  using (private.has_role(array['SUPER_ADMIN']))
  with check (private.has_role(array['SUPER_ADMIN']));
create policy user_roles_del on public.user_roles for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN']));

-- institution ----------------------------------------------------------------
create policy departments_select on public.departments for select to authenticated using (true);
create policy departments_write_ins on public.departments for insert to authenticated with check (private.is_admin());
create policy departments_write_upd on public.departments for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy departments_write_del on public.departments for delete to authenticated using (private.is_admin());

create policy courses_select on public.courses for select to authenticated using (true);
create policy courses_write_ins on public.courses for insert to authenticated with check (private.is_admin());
create policy courses_write_upd on public.courses for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy courses_write_del on public.courses for delete to authenticated using (private.is_admin());

create policy academic_years_select on public.academic_years for select to authenticated using (true);
create policy academic_years_write_ins on public.academic_years for insert to authenticated with check (private.is_admin());
create policy academic_years_write_upd on public.academic_years for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy academic_years_write_del on public.academic_years for delete to authenticated using (private.is_admin());

create policy semesters_select on public.semesters for select to authenticated using (true);
create policy semesters_write_ins on public.semesters for insert to authenticated with check (private.is_admin());
create policy semesters_write_upd on public.semesters for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy semesters_write_del on public.semesters for delete to authenticated using (private.is_admin());

create policy classrooms_select on public.classrooms for select to authenticated using (true);
create policy classrooms_write_ins on public.classrooms for insert to authenticated with check (private.is_admin());
create policy classrooms_write_upd on public.classrooms for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy classrooms_write_del on public.classrooms for delete to authenticated using (private.is_admin());

create policy subjects_select on public.subjects for select to authenticated using (true);
create policy subjects_write_ins on public.subjects for insert to authenticated with check (private.is_admin());
create policy subjects_write_upd on public.subjects for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy subjects_write_del on public.subjects for delete to authenticated using (private.is_admin());

create policy course_subjects_select on public.course_subjects for select to authenticated using (true);
create policy course_subjects_write_ins on public.course_subjects for insert to authenticated with check (private.is_admin());
create policy course_subjects_write_upd on public.course_subjects for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy course_subjects_write_del on public.course_subjects for delete to authenticated using (private.is_admin());

create policy class_sections_select on public.class_sections for select to authenticated using (true);
create policy class_sections_write_ins on public.class_sections for insert to authenticated with check (private.is_admin());
create policy class_sections_write_upd on public.class_sections for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy class_sections_write_del on public.class_sections for delete to authenticated using (private.is_admin());

-- people ---------------------------------------------------------------------
create policy students_select on public.students for select to authenticated
  using (private.student_accessible(id));
create policy students_ins on public.students for insert to authenticated with check (private.is_admin());
create policy students_upd on public.students for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy students_del on public.students for delete to authenticated using (private.is_admin());

create policy student_addresses_select on public.student_addresses for select to authenticated
  using (
    private.is_admin()
    or private.has_role(array['PRINCIPAL'])
    or student_id = private.current_student_id()
    or private.faculty_teaches_student(student_id)
  );
create policy student_addresses_ins on public.student_addresses for insert to authenticated with check (private.is_admin());
create policy student_addresses_upd on public.student_addresses for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy student_addresses_del on public.student_addresses for delete to authenticated using (private.is_admin());

create policy guardians_select on public.guardians for select to authenticated
  using (
    private.is_admin()
    or private.has_role(array['PRINCIPAL'])
    or student_id = private.current_student_id()
    or private.faculty_teaches_student(student_id)
  );
create policy guardians_ins on public.guardians for insert to authenticated with check (private.is_admin());
create policy guardians_upd on public.guardians for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy guardians_del on public.guardians for delete to authenticated using (private.is_admin());

create policy faculty_select on public.faculty for select to authenticated
  using (private.has_any_staff_role() or user_id = auth.uid());
create policy faculty_ins on public.faculty for insert to authenticated with check (private.is_admin());
create policy faculty_upd on public.faculty for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy faculty_del on public.faculty for delete to authenticated using (private.is_admin());

create policy faculty_departments_select on public.faculty_departments for select to authenticated
  using (private.has_any_staff_role());
create policy faculty_departments_ins on public.faculty_departments for insert to authenticated with check (private.is_admin());
create policy faculty_departments_upd on public.faculty_departments for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy faculty_departments_del on public.faculty_departments for delete to authenticated using (private.is_admin());

create policy enrollments_select on public.student_enrollments for select to authenticated
  using (private.student_accessible(student_id));
create policy enrollments_ins on public.student_enrollments for insert to authenticated with check (private.is_admin());
create policy enrollments_upd on public.student_enrollments for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy enrollments_del on public.student_enrollments for delete to authenticated using (private.is_admin());

-- delivery -------------------------------------------------------------------
create policy offerings_select on public.subject_offerings for select to authenticated using (true);
create policy offerings_ins on public.subject_offerings for insert to authenticated with check (private.is_admin());
create policy offerings_upd on public.subject_offerings for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy offerings_del on public.subject_offerings for delete to authenticated using (private.is_admin());

create policy fsa_select on public.faculty_subject_assignments for select to authenticated
  using (private.has_any_staff_role());
create policy fsa_ins on public.faculty_subject_assignments for insert to authenticated with check (private.is_admin());
create policy fsa_upd on public.faculty_subject_assignments for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy fsa_del on public.faculty_subject_assignments for delete to authenticated using (private.is_admin());

create policy timetable_slots_select on public.timetable_slots for select to authenticated using (true);
create policy timetable_slots_ins on public.timetable_slots for insert to authenticated with check (private.is_admin());
create policy timetable_slots_upd on public.timetable_slots for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy timetable_slots_del on public.timetable_slots for delete to authenticated using (private.is_admin());

create policy timetable_entries_select on public.timetable_entries for select to authenticated using (true);
create policy timetable_entries_ins on public.timetable_entries for insert to authenticated with check (private.is_admin());
create policy timetable_entries_upd on public.timetable_entries for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy timetable_entries_del on public.timetable_entries for delete to authenticated using (private.is_admin());

-- attendance -----------------------------------------------------------------
create policy attendance_sessions_select on public.attendance_sessions for select to authenticated
  using (
    private.is_admin()
    or private.has_role(array['PRINCIPAL', 'EXAMINATION_OFFICER'])
    or private.teaches_offering(subject_offering_id)
    or private.student_in_section(section_id)
  );
create policy attendance_sessions_ins on public.attendance_sessions for insert to authenticated
  with check (private.is_admin() or private.teaches_offering(subject_offering_id));
create policy attendance_sessions_upd on public.attendance_sessions for update to authenticated
  using (private.is_admin() or private.teaches_offering(subject_offering_id))
  with check (private.is_admin() or private.teaches_offering(subject_offering_id));
create policy attendance_sessions_del on public.attendance_sessions for delete to authenticated
  using (private.is_admin() or private.teaches_offering(subject_offering_id));

create policy attendance_records_select on public.attendance_records for select to authenticated
  using (
    private.is_admin()
    or private.has_role(array['PRINCIPAL'])
    or student_id = private.current_student_id()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and private.teaches_offering(s.subject_offering_id)
    )
  );
create policy attendance_records_ins on public.attendance_records for insert to authenticated
  with check (
    private.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and private.teaches_offering(s.subject_offering_id)
    )
  );
create policy attendance_records_upd on public.attendance_records for update to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and private.teaches_offering(s.subject_offering_id)
    )
  )
  with check (
    private.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and private.teaches_offering(s.subject_offering_id)
    )
  );
create policy attendance_records_del on public.attendance_records for delete to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.attendance_sessions s
      where s.id = attendance_records.session_id
        and private.teaches_offering(s.subject_offering_id)
    )
  );

-- examinations ---------------------------------------------------------------
create policy grade_bands_select on public.grade_bands for select to authenticated using (true);
create policy grade_bands_ins on public.grade_bands for insert to authenticated with check (private.is_admin());
create policy grade_bands_upd on public.grade_bands for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy grade_bands_del on public.grade_bands for delete to authenticated using (private.is_admin());

create policy examinations_select on public.examinations for select to authenticated
  using (status = 'published' or private.has_any_staff_role());
create policy examinations_ins on public.examinations for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));
create policy examinations_upd on public.examinations for update to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']))
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));
create policy examinations_del on public.examinations for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));

create policy exam_subjects_select on public.examination_subjects for select to authenticated
  using (private.has_any_staff_role() or private.exam_published(examination_id));
create policy exam_subjects_ins on public.examination_subjects for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));
create policy exam_subjects_upd on public.examination_subjects for update to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']))
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));
create policy exam_subjects_del on public.examination_subjects for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));

create policy exam_results_select on public.examination_results for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL', 'EXAMINATION_OFFICER'])
    or private.teaches_exam_subject(examination_subject_id)
    or (
      status in ('published', 'corrected')
      and student_id = private.current_student_id()
    )
  );
create policy exam_results_ins on public.examination_results for insert to authenticated
  with check (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER'])
    or private.teaches_exam_subject(examination_subject_id)
  );
create policy exam_results_upd on public.examination_results for update to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER'])
    or private.teaches_exam_subject(examination_subject_id)
  )
  with check (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER'])
    or private.teaches_exam_subject(examination_subject_id)
  );
create policy exam_results_del on public.examination_results for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));

create policy exam_corrections_select on public.examination_result_corrections for select to authenticated
  using (
    private.has_any_staff_role()
    or exists (
      select 1 from public.examination_results r
      where r.id = examination_result_corrections.result_id
        and r.student_id = private.current_student_id()
        and r.status in ('published', 'corrected')
    )
  );
create policy exam_corrections_ins on public.examination_result_corrections for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'EXAMINATION_OFFICER']));

-- fees -----------------------------------------------------------------------
create policy fee_heads_select on public.fee_heads for select to authenticated using (true);
create policy fee_heads_ins on public.fee_heads for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_heads_upd on public.fee_heads for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_heads_del on public.fee_heads for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy fee_structures_select on public.fee_structures for select to authenticated using (true);
create policy fee_structures_ins on public.fee_structures for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_structures_upd on public.fee_structures for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_structures_del on public.fee_structures for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy fee_structure_items_select on public.fee_structure_items for select to authenticated using (true);
create policy fee_structure_items_ins on public.fee_structure_items for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_structure_items_upd on public.fee_structure_items for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy fee_structure_items_del on public.fee_structure_items for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy concessions_select on public.concessions for select to authenticated
  using (student_id = private.current_student_id() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy concessions_ins on public.concessions for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy concessions_upd on public.concessions for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy concessions_del on public.concessions for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy sfa_select on public.student_fee_assignments for select to authenticated
  using (student_id = private.current_student_id() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy sfa_ins on public.student_fee_assignments for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy sfa_upd on public.student_fee_assignments for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy sfa_del on public.student_fee_assignments for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy installments_select on public.fee_installments for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])
    or exists (
      select 1 from public.student_fee_assignments a
      where a.id = fee_installments.student_fee_id
        and a.student_id = private.current_student_id()
    )
  );
create policy installments_ins on public.fee_installments for insert to authenticated with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy installments_upd on public.fee_installments for update to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])) with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));
create policy installments_del on public.fee_installments for delete to authenticated using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy payments_select on public.fee_payments for select to authenticated
  using (student_id = private.current_student_id() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT']));

create policy allocations_select on public.fee_payment_allocations for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])
    or exists (
      select 1 from public.fee_payments p
      where p.id = fee_payment_allocations.payment_id
        and p.student_id = private.current_student_id()
    )
  );

create policy reversals_select on public.fee_payment_reversals for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])
    or exists (
      select 1 from public.fee_payments p
      where p.id = fee_payment_reversals.payment_id
        and p.student_id = private.current_student_id()
    )
  );

create policy reversal_allocations_select on public.fee_payment_reversal_allocations for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT'])
    or exists (
      select 1
      from public.fee_payment_allocations a
      join public.fee_payments p on p.id = a.payment_id
      where a.id = fee_payment_reversal_allocations.allocation_id
        and p.student_id = private.current_student_id()
    )
  );

-- communications & documents -------------------------------------------------
create policy announcements_select on public.announcements for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL'])
    or private.announcement_visible(id)
  );
create policy announcements_ins on public.announcements for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy announcements_upd on public.announcements for update to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']))
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy announcements_del on public.announcements for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));

create policy announcement_targets_select on public.announcement_targets for select to authenticated
  using (
    private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL'])
    or private.announcement_visible(announcement_id)
  );
create policy announcement_targets_ins on public.announcement_targets for insert to authenticated
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy announcement_targets_upd on public.announcement_targets for update to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']))
  with check (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy announcement_targets_del on public.announcement_targets for delete to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));

create policy announcement_reads_select on public.announcement_reads for select to authenticated
  using (user_id = auth.uid() or private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));
create policy announcement_reads_ins on public.announcement_reads for insert to authenticated
  with check (user_id = auth.uid());
create policy announcement_reads_del on public.announcement_reads for delete to authenticated
  using (user_id = auth.uid());

create policy documents_select on public.documents for select to authenticated
  using (
    private.is_admin()
    or private.has_role(array['PRINCIPAL'])
    or (owner_type = 'student' and student_id = private.current_student_id())
    or (owner_type = 'faculty' and faculty_id = private.current_faculty_id())
    or (owner_type = 'student' and private.faculty_teaches_student(student_id))
    or (owner_type = 'department' and private.has_any_staff_role())
    or (owner_type = 'other' and private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'ACCOUNTANT', 'EXAMINATION_OFFICER']))
  );
create policy documents_ins on public.documents for insert to authenticated
  with check (private.is_admin() or private.has_role(array['FACULTY', 'ACCOUNTANT', 'EXAMINATION_OFFICER']));
create policy documents_upd on public.documents for update to authenticated
  using (private.is_admin() or uploaded_by = auth.uid())
  with check (private.is_admin() or uploaded_by = auth.uid());
create policy documents_del on public.documents for delete to authenticated
  using (private.is_admin());

-- audit ----------------------------------------------------------------------
create policy activity_logs_select on public.activity_logs for select to authenticated
  using (private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'PRINCIPAL']));

-- storage policies -----------------------------------------------------------
do $$
begin
  if to_regclass('storage.objects') is null then
    return;
  end if;

  execute 'drop policy if exists documents_storage_select on storage.objects';
  execute 'drop policy if exists documents_storage_insert on storage.objects';
  execute 'drop policy if exists documents_storage_update on storage.objects';
  execute 'drop policy if exists documents_storage_delete on storage.objects';

  -- visibility follows documents RLS (security_invoker metadata)
  execute $p$
    create policy documents_storage_select on storage.objects for select to authenticated
    using (
      bucket_id = 'documents'
      and exists (
        select 1 from public.documents d
        where d.storage_path = storage.objects.name
          and not d.is_archived
      )
    )
  $p$;

  execute $p$
    create policy documents_storage_insert on storage.objects for insert to authenticated
    with check (
      bucket_id = 'documents'
      and private.has_role(array['SUPER_ADMIN', 'ADMINISTRATOR', 'FACULTY', 'ACCOUNTANT', 'EXAMINATION_OFFICER'])
    )
  $p$;

  execute $p$
    create policy documents_storage_update on storage.objects for update to authenticated
    using (bucket_id = 'documents' and private.is_admin())
    with check (bucket_id = 'documents' and private.is_admin())
  $p$;

  execute $p$
    create policy documents_storage_delete on storage.objects for delete to authenticated
    using (bucket_id = 'documents' and private.is_admin())
  $p$;
end;
$$;

-- remaining FK / query indexes ----------------------------------------------
create index if not exists semesters_course_year_idx on public.semesters (course_id, academic_year_id);
create index if not exists enrollments_student_year_idx on public.student_enrollments (student_id, academic_year_id);
create index if not exists attendance_sessions_section_date_idx on public.attendance_sessions (section_id, session_date desc);
create index if not exists attendance_records_student_status_idx on public.attendance_records (student_id, status);
create index if not exists exam_results_student_status_idx on public.examination_results (student_id, status);
create index if not exists fee_allocations_payment_fee_idx on public.fee_payment_allocations (payment_id, student_fee_id);
create index if not exists announcements_pinned_idx on public.announcements (is_pinned desc, publish_at desc);
