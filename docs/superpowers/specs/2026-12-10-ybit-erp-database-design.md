# YBIT College ERP — Database Design

Date: 2026-12-10
Status: approved with corrections (v2)

## 1. Intent

Replace the two conflicting, half-built schemas with one normalized schema for a single
college: institutional structure, people, academic delivery, attendance, examinations,
fees, communication, documents and audit — with database-enforced integrity and RBAC/RLS.

## 2. Goals

- Stable student identity separate from per-year/per-semester enrollment.
- Historical promotion without overwriting prior enrollments.
- Session-based attendance with efficient percentage aggregation.
- Append-oriented financial ledger; posted payments immutable.
- Multi-role RBAC backed by Supabase Auth, with no self-escalation.
- RLS on every exposed table; recursive-policy-safe helpers in a private schema.
- Reproducible local stack: ordered migrations + deterministic synthetic seed + types.
- CSV/Excel import staging with PRN de-duplication, dry-run and concurrency safety.

## 3. Non-goals

- Multi-tenant SaaS; payroll/hostel/transport/library.
- Real student data import (spec + staging only).
- Frontend UI changes. Only the examination data-access file may be repointed to
  compatibility views if required.

## 4. Anti-goals

- Duplicate student rows per year/exam; mutable `amount_paid`; client-trusted roles;
  `authenticated using (true)` on personal data; JSON for relational data.

## 5. Constraints

- Supabase CLI is the single local runtime: API `:54321`, DB `:54322`, Studio `:54323`,
  Inbucket `:54324`. The old self-hosted stack is stopped; its data dir and named
  volumes are preserved untouched.
- Migrations are the source of truth; `supabase db reset` rebuilds cleanly.
- Postgres 17, UUID PKs, `timestamptz`, snake_case. Frontend Next.js 16 / React 19.

## 6. Approaches

1. Extend old migrations — inherits duplication and requires backtracking. Rejected.
2. Keep both schemas and add a third — three sources of truth. Rejected.
3. **Rebuild as one normalized schema in ordered migrations, with compatibility views.**
   Chosen.

## 7. Schema layout

Schemas: `public` (exposed), `private` (RLS helpers/privileged functions, not exposed),
`staging` (import batches, not exposed).

### A. Identity & access

- `profiles` (1:1 `auth.users`; email, full name, phone, avatar, status).
- `roles` seeded with SUPER_ADMIN, PRINCIPAL, ADMINISTRATOR, FACULTY, ACCOUNTANT,
  EXAMINATION_OFFICER, STUDENT.
- `user_roles` (M:N, `granted_by`, `granted_at`, optional expiry).
- `handle_new_user()` creates profile + default STUDENT assignment.
- `private.guard_user_roles()` trigger + RLS: only SUPER_ADMIN (or postgres/service_role)
  may grant/revoke; no self-escalation.

### B. Institutional structure

- `departments` (code unique, HOD, contact, status).
- `courses` (department FK, degree type, `duration_years`, `total_semesters`, intake).
- `academic_years` (name unique, start/end, `is_active`).
  One active year enforced by partial unique index `where is_active`.
- `semesters` — cohort/course-specific semester **periods**: `academic_year_id`,
  `course_id`, `number`, `term` (odd/even), `start_date`, `end_date`, `status`.
  Unique `(academic_year_id, course_id, number)`; check `start_date < end_date`.
  An academic year therefore holds semesters 1,3,5,7 (odd term) and 2,4,6,8 (even term)
  per course, each with accurate dates and an explicit academic-year relationship.
  `unique(id, course_id)` and `unique(id, academic_year_id)` support composite FKs.
- `classrooms` (code unique, capacity, room type).
- `subjects` (code unique, name, credits, subject_type, hours).
- `course_subjects` (course + semester_number + subject; unique).

### C. Students

- `students` — stable identity: PRN unique, name parts, DOB, gender, contact, photo,
  admission date, admission academic year, admission department/course,
  `current_status` enum(active, inactive, graduated, withdrawn, discontinued).
  `user_id` unique nullable link to profile. Current academics live in enrollments.
- `student_addresses` (permanent/current; structured fields).
- `guardians` (relationship, contact, occupation, primary flag).
- `student_enrollments` — per academic year + semester: course, section, roll number,
  status (enrolled/promoted/completed/withdrawn/discontinued), `promoted_from_id`.
  Unique `(student_id, semester_id)`; promotes create a new row. Composite FKs
  `(semester_id, course_id) → semesters(id, course_id)` and
  `(section_id, course_id, semester_id) → class_sections(id, course_id, semester_id)`
  keep student/course/semester/section consistent at the database level.
- `documents` (see K) replaces a separate student_documents table.

### D. Faculty

- `faculty` — employee_id unique, name parts, department, designation, qualification,
  specialization, joining date, employment type/status, `user_id` unique.
- `faculty_departments` (joint appointments).
- `faculty_subject_assignments` — faculty ↔ `subject_offerings` (unique).
- Documents via `documents`.

### E. Curriculum delivery

- `subject_offerings` — one subject delivered in a course + semester + academic year;
  unique `(course_id, semester_id, subject_id)`.
- `faculty_subject_assignments` as above.

### F. Timetable

- `timetable_slots` (label, start/end time, order).
- `timetable_entries` — AY, semester, course, section, offering, faculty, classroom,
  day_of_week, slot. Conflict prevention scoped to the academic year:
  `(academic_year_id, section_id, day, slot)`,
  `(academic_year_id, faculty_id, day, slot)`,
  `(academic_year_id, classroom_id, day, slot)` (partial indexes where not null).
  Composite FK `(semester_id, academic_year_id)` prevents cross-year entries.
- `class_sections` — course + semester + division (A/B/C), unique, strength, AY.

### G. Attendance

- `attendance_sessions` — offering, section, faculty, date, slot/lecture number,
  topic, status (open/submitted/cancelled), locked_at.
  Unique `(subject_offering_id, section_id, session_date, lecture_no)`.
- `attendance_records` — session, student, status enum(present/absent/late/excused),
  remarks, marked_by. Unique `(session_id, student_id)`.
- Triggers: session writes restricted to assigned faculty/admin; records require the
  student to be enrolled in the offering's course/semester and the session's section.
- `v_attendance_summary` — student × offering totals and percentage.

### H. Examinations

- `examinations` — name, type enum(internal/semester/practical/theory/...),
  AY, semester, course, date range, status, published_at, created_by.
- `examination_subjects` — examination + offering, max/passing marks, exam date/time,
  classroom, invigilator. Unique `(examination_id, subject_offering_id)`.
- `examination_results` — exam subject + student, internal/external/practical marks,
  total (exam snapshot), grade, grade_point, is_pass, is_absent, `status`
  (draft/submitted/verified/published/corrected), entered/verified/published by+at,
  correction reason. Unique `(examination_subject_id, student_id)`.
- `examination_result_corrections` — immutable audit of post-publication changes.
- `grade_bands` — configurable grade/points ranges, seeded.
- Workflow functions (SECURITY DEFINER, `search_path` pinned): `submit_results`,
  `verify_results`, `publish_results`, `correct_published_result`. Students read only
  `published` results (and corrections) for published examinations.

### I. Fees

- `fee_heads` (tuition, development, exam, other).
- `fee_structures` — course + academic year + semester, name, due date, active.
- `fee_structure_items` — structure + head + amount.
- `student_fee_assignments` — student + structure, base/final amount, concession ref,
  due date, status. Unique `(student_id, fee_structure_id)`.
- `concessions` — scholarship/concession per student/AY, fixed or percentage.
- `fee_installments` — student assignment + installment number, amount, due date.
- `fee_payments` — student, receipt_no unique, amount, date, method, transaction ref,
  status (`posted`), received_by. **Insert-only: no UPDATE/DELETE after posting.**
- `fee_payment_reversals` — original payment (unique), amount, reason, actor, at;
  voids are offsetting reversals, never edits to history.
- `fee_payment_allocations` — payment + assignment + optional installment + amount.
- `private.post_fee_payment(...)` — one transaction: row-locks assignments/installments,
  validates amount > 0, each allocation belongs to the same student, allocation total
  ≤ payment amount, and per-assignment/installment allocated total ≤ amount due.
  Inserts payment + allocations atomically; returns receipt.
- `private.reverse_fee_payment(...)` — validates reversible amount, inserts reversal.
- Triggers independently reject over-allocation, cross-student allocation and mutation.
- `v_student_fee_balances` — assigned − allocations + reversals, derived.

### J. Communications

- `announcements` — title, body, category, priority, publish/expiry, status, author,
  optional department.
- `announcement_targets` — typed, referentially valid targets: nullable
  `department_id`, `course_id`, `role_id`, `student_id`, `user_id` FKs plus `is_all`,
  `check (is_all or num_nonnulls(...) = 1)`. No polymorphic id column.
- `announcement_reads` — PK (announcement, user), read_at.
- Read policy computes target visibility; students see only matching published items.

### K. Documents & storage

- `documents` — title, file_name, bucket, storage_path, mime_type, size_bytes,
  category, owner_type, owner_id, nullable student/faculty/department FKs, uploaded_by,
  archived flag. No binary in Postgres.
- Storage bucket `documents`; path `{owner_type}/{owner_id}/{file}`.
  RLS on `storage.objects`: staff roles write; owners and authorized staff read.
- All reporting views are created `with (security_invoker = true)`.

### L. Audit

- `activity_logs` — actor, actor_role, action, entity_type/id, before/after JSONB,
  ip, user agent, timestamp. Append-only.
- Audited tables: students, enrollments, faculty, attendance sessions/records,
  results/publication, fee payments/allocations, user_roles, documents.
- **No user-settable GUC can suppress audit.** Triggers always fire. The controlled
  seed runs as the table owner and explicitly `ALTER TABLE ... DISABLE TRIGGER` for
  bulk sections, re-enabling them at the end.
- `activity_logs` has no INSERT/UPDATE/DELETE policies and a trigger blocking
  UPDATE/DELETE unconditionally.

### M. Import pipeline

- `staging.student_import_batches` — file, AY, status
  (pending/validating/validated/committing/committed/failed), counts, timestamps.
- `staging.student_import_rows` — row number, raw JSONB, parsed columns, validation.
- `staging.import_errors` — batch, row, field, message.
- `staging.validate_student_import(batch)` — `FOR UPDATE` + advisory xact lock, PRN
  duplicates (batch and existing), required-field checks, department/course/AY mapping;
  stores errors; sets `validated`/`failed`.
- `staging.commit_student_import(batch)` — advisory xact lock + `SELECT ... FOR UPDATE`,
  requires `validated`, sets `committing`, inserts students/enrollments with
  `ON CONFLICT (prn) DO NOTHING`, records skips, commits atomically. Re-running a
  committed batch is a no-op; concurrent commits serialize.

## 8. RLS model

Helpers (`private`, SECURITY DEFINER, `search_path = public, pg_temp`, granted only to
`authenticated`): `has_role(text[])`, `has_any_staff_role()`, `current_student_id()`,
`current_faculty_id()`, `teaches_offering(uuid)`, `owns_student(uuid)`.

Policy matrix (row-level):

| Domain | SUPER_ADMIN / ADMIN | PRINCIPAL | FACULTY | ACCOUNTANT | EXAM_OFFICER | STUDENT |
|---|---|---|---|---|---|---|
| profiles | all | read all | self | self | self | self |
| students | all | read | read assigned | read basic | read | self |
| addresses/guardians | all | read | read assigned | none | none | self |
| enrollments | all | read | read assigned | read finance-relevant | read | self |
| attendance | all | read | read/write own sessions | none | read | self |
| exams/results | all | read | read/write assigned | read published | all | own published |
| fees | read | read | none | all | none | self |
| announcements | all | all | targeted | targeted | targeted | targeted |
| documents | all | read | assigned | fee docs | exam docs | self |
| activity_logs | read | read | none | none | none | none |

Every FK is indexed. Every exposed table has explicit grants to `anon` (none),
`authenticated` and `service_role`, RLS enabled, and policies; sensitive personal data
(addresses, guardians, documents) lives in separate, more restrictive tables.

## 9. Seed strategy (deterministic)

- `setseed(0.4242)`; fixed name arrays; unique PRNs `YBIT{year}{seq}`.
- 6 departments, 10 courses, 4 academic years (2023-24 … 2026-27; 2026-27 active),
  per-course semesters 1–8 with odd/even dates, 2 divisions per course-semester.
- 1,800 students spread across years 1–4 with enrollment history from admission year
  (odd + even semesters) and mixed statuses.
- 72 faculty; offerings for prior + active year; assignments; active-year timetable.
- Attendance: active year, odd semesters, last 6 weeks, 3 sessions/subject/week.
- Results: prior academic year, both semesters, 5 subjects/student, verified + published.
- Fees: structures per course/AY/semester; assignments per enrollment; ~60% payments
  through `post_fee_payment`; some concessions and reversals.
- 30 announcements with typed targets/reads; 50 document metadata rows.
- 8 auth test users (one per role + extra student), linked to sample records.
- Audit disabled only via privileged `ALTER TABLE ... DISABLE TRIGGER` during bulk
  load, then re-enabled; sample audit rows inserted.

## 10. Validation plan

- `npx supabase db reset` from empty → migrations + seed succeed.
- `npx supabase test db` (pgTAP): constraints, FK integrity, duplicates, fee/attendance
  invariants, result workflow.
- RLS tests with `set role authenticated` + `request.jwt.claims` for each role,
  including self-escalation and cross-student reads.
- `npx supabase gen types typescript --local` → `frontend/types/database.ts`.
- Checks: no RLS gaps, no recursive policies, all FKs indexed.

## 11. Decisions

- CLI project at repo root `supabase/` alongside preserved `docker/`.
- 1,800 students; attendance for active year only; results for prior year.
- Canonical exam tables replace `exam_*`; compatibility views provided; the exam
  data-access file may be repointed later.
- No materialized views initially.
- Old migrations superseded, not restored; git history preserved.
