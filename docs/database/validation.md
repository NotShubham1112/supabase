# Validation report

Date: 2026-12-10 · Target: local Supabase CLI stack (PostgreSQL 17) · Synthetic data only.

## 1. Environment

| Component | Value |
|---|---|
| CLI | Supabase CLI v3.6 (config: `supabase/config.jsonc`) |
| Project id | `ybit-erp` |
| DB | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |
| API / Studio / Mailpit | `:54321` / `:54323` / `:54324` |
| Node | 20+ |
| Migrations | 14 files, `20261210100000` … `20261210113000` |

The legacy self-hosted stack under `supabase/docker/` was stopped and its containers
removed. Its database directory (`supabase/docker/volumes/db/data`, 1,719 files) and the
named volumes `supabase_db-config` and `supabase_deno-cache` were left untouched.

## 2. Commands executed

```bash
npx supabase start      # first run: pulls images, applies migrations, seeds
npx supabase db reset   # recreate + 14 migrations + seed.sql — PASS
npx supabase test db    # pgTAP — PASS
npx supabase gen types typescript --local > frontend/types/database.ts
```

Final `db reset` output: `Finished supabase db reset on branch main.`
Final `test db` output: `All tests successful. Files=2, Tests=32`.

## 3. Seed verification

Row counts from the live database after `db reset`:

| Table | Rows |
|---|---|
| `departments` | 6 |
| `courses` | 10 |
| `academic_years` | 5 (2022-23 … 2026-27; 2026-27 active) |
| `semesters` | 400 |
| `class_sections` | 800 |
| `students` | 1,800 |
| `student_enrollments` | 8,640 |
| `faculty` | 72 |
| `subjects` | 320 |
| `subject_offerings` | 1,600 |
| `faculty_subject_assignments` | 3,200 |
| `timetable_entries` | 240 |
| `attendance_sessions` | 3,840 |
| `attendance_records` | 69,120 |
| `examinations` | 80 |
| `examination_results` | 11,520 (all `published`) |
| `student_fee_assignments` | 8,640 |
| `fee_installments` | 17,280 |
| `fee_payments` | 833 |
| `fee_payment_allocations` | 833 |
| `fee_payment_reversals` | 80 |
| `announcements` | 30 |
| `documents` | 50 |
| `profiles` / `user_roles` | 8 / 8 |

The seed is deterministic (`setseed(0.4242)` + hash-derived values). Audit triggers are
disabled with owner-level `ALTER TABLE ... DISABLE TRIGGER` during the bulk load and
re-enabled before the 20 audit-history rows are inserted.

## 4. Invariant checks (direct SQL)

| Check | Result |
|---|---|
| Payments where `sum(allocations) > payment.amount` | 0 |
| Enrollments whose course/year disagree with their semester | 0 |
| Attendance rows whose semester/section disagree with their session | 0 |
| Fee assignments where `final_amount <> base_amount - concession_amount` | 0 (pgTAP) |
| Fee balances below zero | 0 (pgTAP) |
| Result rows not in `published`/`corrected` | 0 |
| Tables/views via PostgREST | 3 schemas: `public` exposed; `private` and `staging` not exposed |
| Views with `security_invoker=true` | 7 / 7 |
| Row-level policies | 154 in `public`, 4 on `storage.objects` |

## 5. pgTAP coverage

### `tests/001_constraints.sql` — 17 tests

- duplicate PRN, enrollment, attendance record, timetable slot and exam result are rejected;
- payment over-allocation, cross-student allocation, payment UPDATE and activity-log
  UPDATE are rejected with the expected SQLSTATE;
- `final_amount = base_amount − concession_amount` and non-negative balances;
- enrollment course always matches its semester period;
- CSV import validates, commits exactly one student, creates exactly one enrollment, and a
  second commit is a no-op.

### `tests/002_rls.sql` — 15 tests

- a student sees exactly one student row, one profile, no other guardians and no other
  role assignments;
- a student cannot insert students, change their own academic status, or grant
  themselves `SUPER_ADMIN`;
- a student sees only published/corrected results and no draft announcements;
- an accountant can read the fee ledger and assignments but no guardian data;
- faculty see only attendance sessions for offerings they teach and no other role rows;
- `anon` receives `permission denied` on `students`.

Both suites run inside a transaction and `rollback`, so they do not mutate the seeded
database. They assume the deterministic `seed.sql` fixture (test accounts, the active
academic year and existing class sections), so run `npx supabase db reset` before
`npx supabase test db`.

## 6. Reproduced defects (fixed during validation)

| # | Symptom | Root cause | Fix |
|---|---|---|---|
| 1 | `type "citext" does not exist` while creating `post_fee_payment` | `citext` is in `extensions`; function bodies pin `search_path = public, pg_temp` | receipt parameter/local is `text`; grants updated |
| 2 | `students_admission_department_id_fkey` on seed | course id passed as department id | seed passes `course.department_id` |
| 3 | `column s.course_id does not exist` | `subjects` has no `course_id`; ownership is via code prefix | seeded `course_subjects` joins on course code prefix |
| 4 | `Cannot publish: N result(s) are not verified` | seed ran workflow via direct SQL where `request.jwt.claims` is empty, so the officer check was false | direct-SQL path (`request.jwt.claims` empty) is treated as staff, as with the other workflow RPCs |
| 5 | `column "status" is of type import_status but expression is of type text` | `CASE` returned `text` | explicit `::public.import_status` cast |
| 6 | pgTAP plan mismatch / data-modifying CTE error | test authored with 16 assertions and a nested `WITH ... UPDATE` | `plan(17)` and top-level CTE |

## 7. Honest gaps / unresolved issues

1. **Frontend still uses mock data.** `frontend/.env.local` now points at the CLI stack and
   types are generated, but the pages do not yet query Supabase. No UI was modified.
2. **Legacy examination module is not compatible.** `frontend/app/examination-dept/_lib/db/students.ts`
   queries `students` with `dept_id`, `year`, `semester`, `roll_no` and expects `marks`,
   `results`, `promotion_log`. The new schema has `v_exam_students` as a compatibility
   view, but the data layer has not been repointed. That module will fail until it is.
3. **No cloud deployment.** Everything is local; `supabase db push` / linked-project
   settings have not been exercised.
4. **No performance/load validation.** Indexes cover FKs and hot filters, but no
   `EXPLAIN` baseline or concurrency benchmark was run at 3k-student scale.
5. **`service_role` bypasses RLS by design.** The service key must stay server-side; the
   app currently ships only the anon key.
6. **Workflow RPCs trust a claim-less connection.** Direct `postgres`/service connections
   without `request.jwt.claims` are treated as privileged. This is required for
   migrations/seed; PostgREST always supplies claims. Do not expose those RPCs on a
   connection that can be reached without JWT verification.
7. **Audit rows contain PII snapshots.** Restricted to SUPER_ADMIN/ADMINISTRATOR/PRINCIPAL;
   consider hashing before exporting.
8. **Test password is public.** `Ybit@12345` is a local development credential only.
