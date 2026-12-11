# Relationship map

Normalized PostgreSQL schema. Every relationship is a real foreign key; there is no
JSON payload standing in for a relation. Composite keys are used where a child row must
agree with its parent on more than one column.

## 1. Identity and access

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `auth.users` | `profiles` | 1 → 1 | `CASCADE` (trigger) |
| `profiles` | `user_roles` | 1 → M | `CASCADE` |
| `roles` | `user_roles` | 1 → M | `RESTRICT` |
| `profiles` | `students` / `faculty` | 1 → 0..1 | `SET NULL` |
| `profiles` | `activity_logs.actor_id` | 1 → M | `SET NULL` |
| `profiles` | `*_by` audit columns | 1 → M | `SET NULL` |

A person can own both a student and a faculty record, and can hold several roles.
`user_roles` is the only role source; role codes are never stored as display names.

## 2. Institution and curriculum

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `departments` | `courses` | 1 → M | `RESTRICT` |
| `departments` | `faculty`, `subjects`, `students` (admission) | 1 → M | `RESTRICT` / `SET NULL` |
| `departments.hod_faculty_id` | `faculty` | M → 1 | `SET NULL` |
| `courses` | `semesters` | 1 → M | `RESTRICT` |
| `academic_years` | `semesters` | 1 → M | `RESTRICT` |
| `courses` + `subjects` | `course_subjects` | M:N | `CASCADE` / `RESTRICT` |
| `semesters` + `courses` | `class_sections` | 1 → M | `RESTRICT` |
| `courses` | `students` (admission origin) | 1 → M | `RESTRICT` |

`semesters` is the cohort-specific period: `(academic_year_id, course_id, number)` is
unique, with `term` (`odd`/`even`) and real `start_date`/`end_date`. There is no global
"current semester" column anywhere.

`class_sections` is unique on `(semester_id, division)` and carries the composite key
`(id, course_id, semester_id)` used by enrollment, timetable and attendance.

## 3. People and enrollment

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `students` | `student_addresses`, `guardians` | 1 → M | `CASCADE` |
| `students` | `student_enrollments` | 1 → M | `CASCADE` |
| `semesters` (id + course + academic year) | `student_enrollments` | 1 → M | `RESTRICT` |
| `class_sections` (id + course + semester) | `student_enrollments.section_id` | 1 → M | `RESTRICT` |
| `student_enrollments` | `student_enrollments.promoted_from_id` | 1 → 0..1 | `SET NULL` |
| `faculty` | `faculty_departments` | 1 → M | `CASCADE` |
| `faculty` + `departments` | `faculty_departments` | M:N | `CASCADE` |

`student_enrollments` is unique on `(student_id, semester_id)` and
`(student_id, academic_year_id)`. A promotion inserts a new row; history is never
overwritten. The composite FKs to `semesters` and `class_sections` make it impossible to
enroll a student in a section that belongs to another course or semester.

## 4. Delivery, attendance and examinations

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `subjects` + `semesters` | `subject_offerings` | 1 → M | `RESTRICT` |
| `faculty` + `subject_offerings` | `faculty_subject_assignments` | M:N | `CASCADE` |
| `subject_offerings` + `class_sections` | `attendance_sessions` | 1 → M | `RESTRICT` |
| `attendance_sessions` | `attendance_records` | 1 → M | `CASCADE` |
| `student_enrollments` (student + semester) | `attendance_records` | 1 → M | `CASCADE` |
| `academic_years` + `courses` + `semesters` | `examinations` | 1 → M | `RESTRICT` |
| `examinations` | `examination_subjects` | 1 → M | `CASCADE` |
| `subject_offerings` | `examination_subjects` | 1 → M | `RESTRICT` |
| `examination_subjects` + `student_enrollments` | `examination_results` | 1 → M | `CASCADE` |
| `examination_results` | `examination_result_corrections` | 1 → M | `CASCADE` |

Attendance and examination rows reference the *enrollment* as well as the student, so a
result or attendance record cannot exist for a student/semester pair that was never
enrolled. Timetable entries carry the same composite keys and are unique per
`(academic_year_id, section|faculty|classroom, day_of_week, slot_id)`.

## 5. Fees

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `fee_heads` | `fee_structure_items` | 1 → M | `RESTRICT` |
| `fee_structures` | `fee_structure_items` | 1 → M | `CASCADE` |
| `fee_structures` + `semesters` | `student_fee_assignments` | 1 → M | `RESTRICT` |
| `students` | `student_fee_assignments`, `concessions` | 1 → M | `CASCADE` |
| `student_fee_assignments` | `fee_installments` | 1 → M | `RESTRICT` |
| `students` | `fee_payments` | 1 → M | `RESTRICT` |
| `fee_payments` | `fee_payment_allocations` | 1 → M | `RESTRICT` |
| `fee_payment_allocations` + `fee_installments` | `fee_payment_allocations.installment_id` | M → 1 | `RESTRICT` |
| `fee_payments` | `fee_payment_reversals` | 1 → M | `RESTRICT` |
| `fee_payment_reversals` | `fee_payment_reversal_allocations` | 1 → M | `CASCADE` |
| `fee_payment_allocations` | `fee_payment_reversal_allocations` | 1 → M | `RESTRICT` |

`fee_payments`, `fee_payment_allocations` and the reversal tables are append-only:
`UPDATE`/`DELETE` are rejected by triggers. Offsetting rows replace edits. A composite
FK plus trigger guarantees an allocation's fee assignment belongs to the payment's
student.

## 6. Communication and documents

| Parent | Child | Cardinality | On delete |
|---|---|---|---|
| `announcements` | `announcement_targets` | 1 → M | `CASCADE` |
| `announcements` | `announcement_reads` | 1 → M | `CASCADE` |
| `profiles` / `students` / `roles` / `courses` / `departments` | `announcement_targets` | 1 → M | `CASCADE` |
| `profiles` | `announcement_reads` | 1 → M | `CASCADE` |
| `students` / `faculty` / `departments` | `documents` | 1 → M | `CASCADE` |
| `documents.storage_path` | `storage.objects.name` | 1 → 1 | managed by storage policy |

Announcement targeting is typed: one nullable FK per audience kind (`user_id`,
`student_id`, `role_id`, `course_id`, `department_id`) plus `is_all`. There is no
polymorphic `target_id`/`target_type` pair, so the database can enforce every reference.

## 7. Import staging

`staging.student_import_batches` → `staging.student_import_rows` → `staging.import_errors`
(`CASCADE`). Staging rows reference the academic year. They intentionally do **not**
reference course/semester/section: the importer validates those by code and only writes
canonical rows during `commit_student_import`.
