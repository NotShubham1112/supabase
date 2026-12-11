# Security model

All access is mediated by PostgreSQL row-level security (RLS). The frontend uses the
**anon** key plus a user JWT; `service_role` is never shipped to the browser.

## 1. Roles

Roles are rows in `public.roles`, assigned through `public.user_roles`. A user may hold
several roles (e.g. a faculty member who is also an examination officer). The default
role on signup is `STUDENT`, created by the `auth.users` trigger.

| Code | Purpose |
|---|---|
| `SUPER_ADMIN` | Full control, including role assignments |
| `PRINCIPAL` | Institutional read/oversight |
| `ADMINISTRATOR` | Day-to-day administration |
| `FACULTY` | Assigned offerings, attendance, draft results |
| `ACCOUNTANT` | Fee structures, assignments, payments, reversals |
| `EXAMINATION_OFFICER` | Examinations, schedules, result workflow |
| `STUDENT` | Own records, published results, own fees |

### Escalation protection

- `public.user_roles` INSERT/UPDATE/DELETE policies require `SUPER_ADMIN`.
- `private.guard_user_roles()` is a second, independent check on the same table. It
  rejects any change made by a JWT caller who is not `SUPER_ADMIN`; it never trusts a
  role value supplied by the client.
- `activity_logs` records every role change.
- Students and staff cannot grant themselves or anyone else a role.

## 2. Helper functions

Helpers live in `private`, are `SECURITY DEFINER` with a pinned `search_path`, and are
granted only to `authenticated` / `service_role`. Because they are definers, policies
cannot recurse through `user_roles`, `students` or `faculty`.

| Function | Meaning |
|---|---|
| `private.has_role(text[])` | Caller holds any listed role (expiry-aware) |
| `private.is_admin()` | SUPER_ADMIN or ADMINISTRATOR |
| `private.has_any_staff_role()` | Any non-student role |
| `private.current_student_id()` | Student row linked to the caller |
| `private.current_faculty_id()` | Faculty row linked to the caller |
| `private.teaches_offering(uuid)` | Caller is assigned to a subject offering |
| `private.faculty_teaches_student(uuid)` | Caller teaches any offering of that student |
| `private.student_accessible(uuid)` | Staff scope or self |
| `private.student_in_section(uuid)` | Caller is enrolled in that section |
| `private.teaches_exam_subject(uuid)` | Caller teaches the examined offering |
| `private.announcement_visible(uuid)` | Published + targeted to the caller |

## 3. Policy matrix

| Table group | Read | Write |
|---|---|---|
| `profiles` | self; all staff | self or admin (update); admin (insert/delete) |
| `roles` | authenticated | `SUPER_ADMIN` |
| `user_roles` | self; SUPER_ADMIN/ADMINISTRATOR/PRINCIPAL | `SUPER_ADMIN` |
| `departments`, `courses`, `academic_years`, `semesters`, `classrooms`, `subjects`, `course_subjects`, `class_sections`, `subject_offerings`, `timetable_*` | authenticated | admin |
| `students` | `student_accessible` (self / assigned faculty / admin / principal / accountant / exam officer) | admin |
| `student_addresses`, `guardians` | self; admin/principal; assigned faculty | admin |
| `faculty`, `faculty_departments` | staff; self | admin |
| `student_enrollments` | `student_accessible` | admin |
| `faculty_subject_assignments` | staff | admin |
| `attendance_sessions` | admin; principal/exam officer; assigned faculty; students in section | admin or assigned faculty |
| `attendance_records` | admin; principal; self; assigned faculty | admin or assigned faculty |
| `examinations`, `examination_subjects` | published (students); staff | exam officer/admin |
| `examination_results` | exam staff; assigned faculty; self **only published/corrected** | exam staff or assigned faculty (draft workflow) |
| `examination_result_corrections` | staff; affected student | exam officer/admin |
| `fee_heads`, `fee_structures`, `fee_structure_items` | authenticated | accountant/admin |
| `concessions`, `student_fee_assignments`, `fee_installments` | self; accountant/admin | accountant/admin |
| `fee_payments`, `fee_payment_allocations`, `fee_payment_reversals`, `fee_payment_reversal_allocations` | self; accountant/admin | **no direct writes** — only `post_fee_payment` / `reverse_fee_payment` |
| `announcements`, `announcement_targets` | targeted staff/students | admin/principal |
| `announcement_reads` | self; admin/principal | self insert; self delete |
| `documents` | admin/principal; owner; assigned faculty; department docs for staff | admin; faculty/accountant/exam officer upload |
| `activity_logs` | SUPER_ADMIN/ADMINISTRATOR/PRINCIPAL | append-only by triggers |
| `staging.*` | none | import RPCs only |

`anon` has **no** table privileges. `authenticated` receives `SELECT` on all public tables
plus DML on the writable list; tables without an RLS policy remain effectively read-only.

## 4. Financial integrity

- `fee_payments` and `fee_payment_allocations` are append-only. Triggers reject UPDATE and
  DELETE regardless of role.
- `public.post_fee_payment(...)` is the only posting path. It validates positive amounts,
  locks the payment/assignment/installment rows, requires all allocations to belong to
  the payment's student, and enforces the payment, assignment and installment ceilings.
- `public.reverse_fee_payment(...)` inserts offsetting reversals and per-allocation
  reversal rows; it never edits history.
- `private.fee_payment_*_guard()` triggers re-check the same invariants, so direct SQL
  cannot bypass the RPC contract.
- Balances come from `v_student_fee_balances` (allocated − reversed), not a mutable
  `amount_paid` column.

## 5. Examination integrity

- Results move `draft → submitted → verified → published → corrected`.
- Only published/corrected results are student-visible.
- Publishing refuses when any result for the exam is still draft/submitted.
- Corrections insert an immutable row into `examination_result_corrections` with the old
  and new totals, grade, reason and actor.
- Only the exam officer, administrator or super admin can verify/publish/correct; assigned
  faculty can enter and submit drafts.

## 6. Attendance integrity

- A session is unique per offering + section + date + lecture number.
- API callers must be assigned to the offering (trigger + RLS).
- A record is unique per session + student, and its enrollment must match the session's
  semester and section (composite foreign keys).
- Locked/submitted sessions are read-only for non-admins.

## 7. Audit

`public.activity_logs` is append-only: no INSERT/UPDATE/DELETE policies, and a trigger
rejects UPDATE/DELETE even for table owners. Triggers record actor, roles, action, entity,
before/after JSONB, IP and user agent for students, enrollments, faculty, attendance,
results, fee postings/allocations/assignments, role changes and documents.

There is no user-settable GUC that suppresses auditing. The seed disables the audit
triggers only through owner-level `ALTER TABLE ... DISABLE TRIGGER`, then re-enables them.

## 8. Storage

Bucket `documents` (private). Object visibility follows the `documents` metadata row:
an object is readable only when its metadata row is readable by the caller. Uploads are
limited to admin, faculty, accountant and examination officer roles; deletes are admin-only.

## 9. Import

`staging` is not exposed through PostgREST and has RLS enabled with no policies.
`create_student_import_batch`, `validate_student_import` and `commit_student_import`
require an administrator JWT, take advisory + row locks, and commit students and
enrollments atomically. PRNs are never overwritten.

## 10. Known limitations

- `service_role` and direct `postgres` connections bypass RLS by design. Keep the
  service-role key server-side.
- SECURITY DEFINER workflow functions treat a connection with **no** `request.jwt.claims`
  as privileged. This is required for migrations/seed and matches Supabase’s own pattern;
  every application request through PostgREST carries claims.
- The accountant can read full student identity (needed for billing) but not addresses,
  guardians or documents.
- `activity_logs` stores complete before/after row snapshots, which can contain personal
  data; it is restricted to three admin roles. Consider column hashing if audit data is
  exported.
- Local JWT secrets and test passwords are development-only credentials.
