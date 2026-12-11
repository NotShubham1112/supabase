# YBIT ERP Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

> **Status (2026-12-10):** Implemented and validated locally. `npx supabase db reset` and `npx supabase test db` pass (2 files / 32 tests). No git commit was made. Two implementation differences from this plan are reflected below: the CLI uses `config.jsonc`, and import/fee workflow RPCs are in `public` (with `private` guards) so PostgREST can call them.

**Goal:** Replace the deleted/conflicting ERP schema with one secure, normalized local Supabase database, deterministic seed and generated types.

**Architecture:** Ordered SQL migrations build identity/RBAC, institution, people, delivery, attendance, examinations, fees, communications/documents, audit, import staging and RLS. Privileged logic lives in `private`; import in `staging`; reporting views use `security_invoker = true`. Seed is deterministic.

**Tech Stack:** Supabase CLI 3.x, PostgreSQL 17, pgTAP, TypeScript type generation.

**Spec:** `docs/superpowers/specs/2026-12-10-ybit-erp-database-design.md`
**Architecture:** `docs/database/architecture.md`

## Global Constraints

- Single college; no tenant column.
- Runtime: `npx supabase start` — API 54321, DB 54322, Studio 54323.
- Migrations are source of truth; `npx supabase db reset` must pass.
- UUID PKs, snake_case, `timestamptz`, explicit `search_path` in privileged functions.
- No seeded real personal data; 1,800 synthetic students.
- Do not restore `frontend/supabase/migrations/*` (superseded).
- Do not change frontend UI components.
- No secrets committed.

## Review Focus

- Concurrent/duplicate fee posting and allocation over-limit (money must not be lost or duplicated).
- Cross-student data leaks through views or exam/fee joins.
- Role self-escalation and role changes by non-admins.
- Attendance writes by faculty not assigned to the offering.
- PRN re-import / duplicate batch commit.

---

### Task 1: CLI scaffold and config

**Files:** create `supabase/config.jsonc`, `supabase/.gitignore`, `.env` docs.

- [x] Run `npx supabase init` at repo root (keeps `supabase/docker`).
- [x] Set project_id `ybit-erp`, ports 54321/54322/54323/54324, seed enabled, auth site URL `http://localhost:3000`.
- [x] Verify `npx supabase config` parses.
- [ ] Commit.

### Task 2: Bootstrap migration

**Files:** `supabase/migrations/20261210100000_bootstrap.sql`

- [x] Create `private`, `staging` schemas; revoke public; grant usage to authenticated.
- [x] Extensions `pgcrypto`, `citext`, `pg_trgm`.
- [x] All enums (student/enrollment status, term, subject/employment/faculty, attendance/session, exam/result, payment method, fee status, announcement, document, import).
- [x] `public.set_updated_at()` trigger function.
- [x] `db reset` after Task 16 verifies.

### Task 3: Identity and RBAC

**Files:** `20261210101000_identity.sql`

- [x] `profiles`, `roles`, `user_roles`; seed 7 roles.
- [x] `handle_new_user` trigger (profile + STUDENT role); revoke execute.
- [x] `private.guard_user_roles` trigger (no self-escalation; postgres/service_role bypass).
- [x] `private.has_role(text[])`, `has_any_staff_role()`, `is_admin()`.
- [x] Indexes on `user_roles(user_id)`, `(role_id)`.

### Task 4: Institution

**Files:** `20261210102000_institution.sql`

- [x] `departments`, `courses`, `academic_years` (+ partial unique active), `semesters` (course+AY+number+term+dates, composite uniques), `classrooms`.

### Task 5: Curriculum and sections

**Files:** `20261210103000_curriculum.sql`

- [x] `subjects`, `course_subjects`, `class_sections` (composite uniques for enrollment FKs).

### Task 6: People and enrollment

**Files:** `20261210104000_people.sql`

- [x] `students`, `student_addresses`, `guardians`, `faculty`, `faculty_departments`.
- [x] `student_enrollments` with composite FKs `(semester_id, course_id)`, `(semester_id, academic_year_id)`, `(section_id, course_id, semester_id)`.
- [x] Unique/partial indexes for PRN, roll per section, primary guardian.
- [x] All FK indexes.

### Task 7: Delivery and timetable

**Files:** `20261210105000_delivery.sql`

- [x] `subject_offerings` (composite unique id/course/semester/AY).
- [x] `faculty_subject_assignments`.
- [x] `timetable_slots`, `timetable_entries`; conflict unique indexes scoped to `academic_year_id` for section/faculty/classroom.

### Task 8: Attendance

**Files:** `20261210106000_attendance.sql`

- [x] `attendance_sessions` (offering+section+date+lecture unique; course/semester composite FKs).
- [x] `attendance_records` unique `(session_id, student_id)`.
- [x] Triggers: session consistency; record requires enrollment in session semester/section; locked session immutable.
- [x] `v_attendance_summary` (security_invoker).

### Task 9: Examinations and result workflow

**Files:** `20261210107000_examinations.sql`

- [x] `examinations`, `examination_subjects`, `grade_bands`, `examination_results`, `examination_result_corrections`.
- [x] Composite FKs tying exam subject to exam and offering.
- [x] Functions: `submit_exam_results`, `verify_exam_results`, `publish_exam_results`, `correct_exam_result`.
- [x] `v_exam_results` (security_invoker).

### Task 10: Fees and payment ledger

**Files:** `20261210108000_fees.sql`

- [x] `fee_heads`, `fee_structures`, `fee_structure_items`, `concessions`, `student_fee_assignments`, `fee_installments`.
- [x] `fee_payments` (insert-only trigger), `fee_payment_allocations`, `fee_payment_reversals`, `fee_payment_reversal_allocations`.
- [x] `public.post_fee_payment`, `public.reverse_fee_payment` with row locks and validation.
- [x] Allocation/reversal/installment guard triggers.
- [x] `v_student_fee_balances` (security_invoker).

### Task 11: Announcements, documents, storage

**Files:** `20261210109000_comms_documents.sql`

- [x] `announcements`, typed `announcement_targets`, `announcement_reads`.
- [x] `documents` with owner consistency checks; `documents` storage bucket.
- [x] Visibility helper `private.announcement_visible(uuid)`.

### Task 12: Audit

**Files:** `20261210110000_audit.sql`

- [x] `activity_logs` (append-only trigger).
- [x] `private.log_activity` trigger attached to audited tables; no runtime suppression.

### Task 13: Import staging

**Files:** `20261210111000_import.sql`

- [x] `staging.student_import_batches`, `.student_import_rows`, `.import_errors`.
- [x] `public.validate_student_import` (advisory + row lock, PRN/mapping checks).
- [x] `public.commit_student_import` (advisory + row lock, status gate, ON CONFLICT, idempotent).

### Task 14: Views

**Files:** `20261210112000_views.sql`

- [x] `v_students_current`, `v_attendance_summary`, `v_student_fee_balances`, `v_exam_results`, `v_faculty_workload`, `v_dashboard_counts`; all `security_invoker`.

### Task 15: RLS, grants, indexes

**Files:** `20261210113000_rls.sql`

- [x] Enable RLS on every public table.
- [x] Explicit revoke/schema grants; `anon` no access; `service_role` all.
- [x] Policies per domain/role matrix; no `using (true)` on personal data.
- [x] Storage policies for bucket `documents`.
- [x] Remaining FK/query indexes.

### Task 16: Deterministic seed

**Files:** `supabase/seed.sql`

- [x] 6 departments, 10 courses, 4 AYs, semesters 1–8 per course/AY, sections.
- [x] 72 faculty, curriculum/offerings/assignments, timetable (active year).
- [x] 1,800 students + addresses/guardians + historical enrollments.
- [x] Attendance (active odd semesters), prior-year results through workflow, fee structures/assignments/payments/reversals.
- [x] Announcements/targets/reads, document metadata, 8 auth test users.
- [x] Disable audit triggers only via owner DDL around bulk inserts; re-enable.

### Task 17: Start, reset, generate types

- [x] `npx supabase start` (only stack).
- [x] `npx supabase db reset` — zero errors.
- [x] `npx supabase gen types typescript --local > frontend/types/database.ts`.

### Task 18: Database and security tests

**Files:** `supabase/tests/*.sql`, `scripts/verify-rls.mjs` (optional).

- [x] pgTAP: duplicate enrollment/session/result, timetable conflicts, fee over-allocation, cross-student allocation, audit immutability, import idempotency.
- [x] RLS: student own-only, faculty assigned-only, accountant fee-only, self-escalation denied, anon denied.
- [x] Fix failures; rerun `npx supabase test db`.

### Task 19: Documentation

**Files:** `docs/database/README.md`, `docs/database/security.md`, `docs/import/students-csv-spec.md`, update root README.

- [x] Commands, ERD, role matrix, test results, known limitations.
