# YBIT ERP database

Single-college PostgreSQL 17 schema managed by the Supabase CLI. The frontend is a
Next.js app; this directory is the source of truth for schema, security, seed data and
generated types.

## Quick start

From the repository root:

```bash
npx supabase start     # API :54321, DB :54322, Studio :54323, Mailpit :54324
npx supabase status    # prints keys and URLs
npx supabase db reset  # rebuild schema + deterministic seed
```

The first `start` pulls images and can take several minutes. Only one local stack should
run at a time. The legacy self-hosted stack under `supabase/docker/` is stopped; its data
directory and volumes were preserved untouched and are **not** used by the CLI.

`frontend/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
```

Never put the service-role key in the frontend.

## Layout

```text
supabase/
+-- config.jsonc                 # CLI v3 configuration (TOML was removed in CLI v3)
+-- migrations/
    +-- 20261210100000_bootstrap.sql          # schemas, extensions, enums, updated_at
    +-- 20261210101000_identity.sql           # profiles, roles, user_roles, RBAC helpers
    +-- 20261210102000_institution.sql        # departments, courses, years, semester periods
    +-- 20261210103000_curriculum.sql         # subjects, curriculum, class sections
    +-- 20261210104000_people.sql             # students, guardians, faculty, enrollments
    +-- 20261210105000_delivery.sql           # offerings, assignments, timetable
    +-- 20261210106000_attendance.sql         # sessions, records, summary view
    +-- 20261210107000_examinations.sql       # exams, results, result workflow
    +-- 20261210108000_fees.sql               # ledger, allocations, reversals, posting RPC
    +-- 20261210109000_comms_documents.sql    # announcements, documents, storage bucket
    +-- 20261210110000_audit.sql              # append-only activity log
    +-- 20261210111000_import.sql             # staging + validate/commit RPCs
    +-- 20261210112000_views.sql              # reporting views (security_invoker)
    +-- 20261210113000_rls.sql                # RLS, grants, storage policies, indexes
+-- seed.sql                     # deterministic synthetic data
+-- tests/                       # pgTAP suites
```

Three schemas: `public` (exposed), `private` (helpers/workflow internals, not exposed),
`staging` (import batches, not exposed).

## Seed

`supabase db reset` runs the seed after migrations. It is deterministic (`setseed(0.4242)`
plus hash-based values), contains no real personal data, and produces approximately:

| Data | Volume |
|---|---|
| Departments | 6 |
| Courses | 10 (4 years / 8 semesters) |
| Academic years | 5 (2022-23 … 2026-27; 2026-27 active) |
| Students | 1,800 across five admission cohorts |
| Enrollments | 8,640 historical rows |
| Faculty | 72 |
| Subjects / offerings | 320 / 1,600 |
| Class sections | 800 |
| Timetable entries | 240 (active year, odd term) |
| Attendance | 3,840 sessions, 69,120 records |
| Examinations | 80 (2025-26) with 11,520 published results |
| Fee assignments / installments | 8,640 / 17,280 |
| Fee payments / allocations / reversals | 833 / 833 / 80 |
| Announcements / documents | 30 / 50 metadata rows |

Test accounts (password `Ybit@12345`):

| Email | Role |
|---|---|
| `superadmin@ybit.edu` | SUPER_ADMIN |
| `principal@ybit.edu` | PRINCIPAL |
| `admin@ybit.edu` | ADMINISTRATOR |
| `faculty@ybit.edu` | FACULTY (linked to a faculty record) |
| `accounts@ybit.edu` | ACCOUNTANT |
| `exams@ybit.edu` | EXAMINATION_OFFICER |
| `student@ybit.edu` | STUDENT (linked to a student record) |
| `student2@ybit.edu` | STUDENT (second student record) |

## Types

```bash
npx supabase gen types typescript --local > frontend/types/database.ts
```

Regenerate after every schema change.

## Tests

```bash
npx supabase test db
```

The pgTAP suites cover duplicate prevention, timetable conflicts, fee over-allocation and
cross-student allocation, payment/audit immutability, import idempotency and role
isolation. Latest run: **2 files, 32 tests, all passing** (see
`docs/database/validation.md`).

## Documentation

| Document | Contents |
|---|---|
| `docs/database/architecture.md` | ERD, modelling decisions, views, indexes |
| `docs/database/relationships.md` | FK/cardinality map with delete rules |
| `docs/database/security.md` | Role matrix, RLS policies, financial/exam integrity |
| `docs/database/validation.md` | Commands, seed volumes, invariant checks, gaps |
| `docs/import/students-csv-spec.md` | CSV columns and staged import workflow |

## Useful SQL

```bash
docker exec -it supabase_db_ybit-erp psql -U postgres -d postgres
```

```sql
select * from public.v_dashboard_counts;
select * from public.v_student_fee_balances limit 10;
select * from public.v_attendance_summary limit 10;
```

## Notes

- CLI v3.6 uses `config.jsonc`; older documentation referencing `config.toml` does not
  apply to this project.
- Migrations are the source of truth. Do not edit the database through Studio and expect
  it to survive `db reset`.
- The old `frontend/supabase/migrations/*` files are superseded. They remain in git
  history only.
- See `docs/database/architecture.md`, `docs/database/relationships.md`,
  `docs/database/security.md`, `docs/database/validation.md` and
  `docs/import/students-csv-spec.md`.
