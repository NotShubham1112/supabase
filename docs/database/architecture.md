# YBIT College ERP — Database Architecture

Synthetic/local development. Single college. PostgreSQL 17 + Supabase.

## 1. Schemas

| Schema | Purpose | Exposed |
|---|---|---|
| `public` | Domain tables, views, RPCs used by the app | yes (PostgREST) |
| `private` | RLS helpers, payment/result workflow functions, audit trigger | no |
| `staging` | CSV/Excel import batches, rows, errors | no |

## 2. Entity groups

```
auth.users 1────1 profiles ──M:N── roles            (user_roles)
                        │
                        ├──1:1 students  (optional)
                        └──1:1 faculty   (optional)

departments 1──M courses 1──M semesters (per academic_year)
     │                 │            │
     │                 │            └──M class_sections
     │                 └──M course_subjects ──M subjects
     │
     └──M faculty / students (admission origin)

academic_years 1──M semesters
semesters 1──M student_enrollments ── students
semesters 1──M subject_offerings ── subjects
subject_offerings 1──M faculty_subject_assignments ── faculty
subject_offerings 1──M attendance_sessions 1──M attendance_records ── students
subject_offerings 1──M examination_subjects ── examinations
examination_subjects 1──M examination_results ── students
students 1──M guardians / addresses / documents / fee assignments / payments
fee_assignments 1──M fee_installments
fee_payments 1──M fee_payment_allocations ── fee_assignments
fee_payments 1──M fee_payment_reversals
announcements 1──M announcement_targets / announcement_reads
```

## 3. Core modelling decisions

### 3.1 Identity vs enrollment

`students` holds permanent identity (PRN, name, DOB, admission origin, status).
`student_enrollments` holds one row per academic year + semester. Promotion inserts a
new row and links `promoted_from_id`; prior rows are never overwritten.

Consistency is enforced with composite foreign keys:

- `semesters unique (id, course_id)`; enrollment FK `(semester_id, course_id)`.
- `class_sections unique (id, course_id, semester_id)`; enrollment FK
  `(section_id, course_id, semester_id)`.
- `subject_offerings unique (id, course_id, semester_id)`; timetable, attendance and
  exams reference offerings through those keys.

### 3.2 Semester periods

`semesters` are course- and cohort-specific periods inside an academic year:
`(academic_year_id, course_id, number, term, start_date, end_date)`.
An AY contains 1/3/5/7 in the odd term and 2/4/6/8 in the even term for a 4-year course;
2-year courses have 1–4. Dates are stored per semester, so cohorts can differ.

### 3.3 Delivery

`subject_offerings` = subject taught to a course in a semester of a specific AY.
`faculty_subject_assignments` links faculty to offerings. `class_sections` are divisions
(A/B/C) of a course-semester. `timetable_entries` bind section + offering + faculty +
classroom + slot.

Timetable conflicts are unique indexes scoped to `academic_year_id` (not global):
section, faculty and classroom cannot be double-booked in the same AY/day/slot.

### 3.4 Attendance

One `attendance_sessions` row per lecture (offering + section + date + lecture number),
then one `attendance_records` row per student. Unique keys prevent duplicate sessions
and duplicate student records. Percentage is computed by `v_attendance_summary`.

### 3.5 Examinations

`examinations` → `examination_subjects` (one per offering) → `examination_results`
(one per student). Result lifecycle is explicit:

```
draft → submitted → verified → published → corrected
```

Only published results are student-visible. Corrections are recorded in
`examination_result_corrections` (old/new marks, reason, actor) and never destroy the
original history.

### 3.6 Fees (append-oriented)

Fee structures produce `student_fee_assignments`; installments split the amount.
`fee_payments` are insert-only. `fee_payment_allocations` distribute a payment across
assignments/installments. Voids are `fee_payment_reversals`, not edits.

Posting runs through `public.post_fee_payment(...)` with row locks and validates:

- payment amount > 0;
- allocation sum ≤ payment amount;
- every allocation belongs to the payment's student;
- allocated total ≤ assignment/installment amount.

Balances are derived by `v_student_fee_balances`.

### 3.7 RBAC & RLS

Roles are rows (`roles`), assignments are rows (`user_roles`). Helpers in `private`
run `SECURITY DEFINER` with pinned `search_path`, so policies never recurse and the
helpers are not exposed through PostgREST. `authenticated` gets EXECUTE; `anon` does not.

Policy intent by role:

- SUPER_ADMIN / ADMINISTRATOR: institutional administration.
- PRINCIPAL: read/oversight.
- FACULTY: assigned offerings; attendance and draft results.
- ACCOUNTANT: fee tables and minimal student identity.
- EXAMINATION_OFFICER: exams, schedules, results workflow.
- STUDENT: only their own records, published results, own fees/documents.

Sensitive data is separated: addresses, guardians and documents have narrower policies
than the core `students` row.

### 3.8 Audit

`activity_logs` is append-only. Triggers on high-value tables write actor/action/before/
after. There is no GUC to disable auditing at runtime; only the privileged seed process
may `ALTER TABLE ... DISABLE TRIGGER` for bulk load, then re-enables them.

### 3.9 Import

`staging` tables hold raw CSV rows. `validate_student_import` reports PRN duplicates,
missing fields and mapping failures. `commit_student_import` is transactional, idempotent
(`ON CONFLICT (prn) DO NOTHING`) and serialized with advisory + row locks, so concurrent
or repeated commits cannot duplicate students.

## 4. Views

| View | Purpose | Security |
|---|---|---|
| `v_students_current` | student + latest enrollment/course/section/roll | `security_invoker` |
| `v_attendance_summary` | per student × offering present/absent/percentage | `security_invoker` |
| `v_student_fee_balances` | assigned, paid, concession, balance, status | `security_invoker` |
| `v_exam_results` | student result with exam/subject/course labels | `security_invoker` |
| `v_faculty_workload` | faculty × offering load | `security_invoker` |
| `v_dashboard_counts` | lightweight institutional counts | `security_invoker` |

All views use `WITH (security_invoker = true)` so the caller's RLS applies.

## 5. Indexing

Indexes cover every FK used for joins, plus:

- `students(prn)`, `students(lower(last_name), lower(first_name))`;
- `student_enrollments(student_id, academic_year_id)`, `(section_id)`;
- attendance `(session_id)`, `(student_id)`, sessions `(session_date)`;
- `examination_results(student_id)`, `(examination_subject_id)`;
- `fee_payments(student_id, payment_date)`, allocations `(student_fee_id)`;
- timetable `(academic_year_id, section_id, day_of_week, slot_id)`;
- announcements `(publish_at, expires_at)`, targets by each FK.

## 6. Migration order

```
01 extensions, schemas, enums, private helpers
02 identity: profiles, roles, user_roles, auth trigger
03 institution: departments, courses, academic_years, semesters, classrooms
04 curriculum: subjects, course_subjects, class_sections
05 people: students, addresses, guardians, faculty, enrollments
06 delivery: subject_offerings, faculty assignments, slots, timetable
07 attendance
08 examinations + result workflow
09 fees + payment workflow
10 announcements + documents/storage
11 audit
12 import staging
13 views
14 RLS policies, grants, FK indexes
```

`supabase/seed.sql` runs after migrations.
