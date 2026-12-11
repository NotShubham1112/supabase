# Student Management — Supabase End-to-End Integration (Design)

**Date:** 2026-12-10  
**Status:** proposed (awaiting approval)  
**Scope:** Option 2 — Phase 0 foundation gaps + Phase 1 Student Management vertical slice. No UI redesign. No database redesign (additive RPC migration only, if approved).

## Intent / why

Make Student Management genuinely work against the real Supabase backend (not mock React state): authenticated/RBAC-gated reads and writes, real validation and DB errors, atomic multi-row operations, server-side pagination, and UI states that reflect reality. This becomes the reference pattern for the remaining ERP modules.

## Goals

- Student list/detail read from Supabase (`v_students_current` + canonical tables) with server-side search/filter/sort/pagination (1,800-row seed safe).
- Create, edit, status change, promote, transfer, division change persist to DB and survive refresh.
- Multi-row/transactional student operations execute atomically (single DB transaction).
- Authorization enforced by Supabase Auth identity + assigned roles (`user_roles`, expired filtered) + server guards + PostgreSQL RLS; UI gates are UX only.
- Components do not call Supabase directly; they use typed domain services/hooks. Mutations invalidate/refetch and show meaningful success/error/loading/empty states.
- No silent mock fallback for the migrated student path. Missing schema support is surfaced as “Not recorded” / explicit error, never fabricated.

## Non-goals / anti-goals

- No UI rebuild/restyle; keep existing pages/dialogs/tables/routes (`principal-dashboard/students`, `[id]`).
- No redesign of existing migrations/tables/RLS. No service-role key in browser.
- No full-module rollout (fees/attendance/exams/etc.) beyond what Student slice needs; no mock-file deletion except imports made dead by this slice.
- No fake fields not backed by schema (e.g. Aadhaar/PAN/religion/caste/admissionType/SSC/HSC/photo) — render “Not recorded”.
- Anti-goal: “works” only when the table renders; a module is done only when reads/writes/refresh/RLS/validation pass.

## Constraints / facts (from repo)

- Next.js 16.5 / React 19, `@supabase/ssr` + `@supabase/supabase-js`, zod + RHF present. `frontend/proxy.ts` + `lib/supabase/*` + `lib/auth/*` already wired; layouts gate by area/session.
- `components/erp/data-context.tsx` currently seeds mock data and hydrates some entities read-only with silent fallback; student pages mutate local state only.
- DB/types: `students`, `student_enrollments`, `student_addresses`, `guardians`, `v_students_current` exist in `frontend/types/database.ts` and migrations. **No** `create_student_with_enrollment` / `promote_student` / `transfer_student` RPCs exist today (verified in `supabase/migrations`). Fee/exam RPC precedent exists.
- `lib/services/`, `lib/hooks/`, `lib/validations/` do not exist yet. Session resolution is duplicated (`lib/auth/actions.ts` and `lib/auth/session.ts`).

## Approaches (how to make student writes atomic)

1. **Additive RPC migration (chosen).** Add narrowly scoped SQL functions `create_student_with_enrollment`, `promote_student`, `transfer_student` (and small helpers as needed) that perform multi-row changes in one transaction; grant to `authenticated` (RLS/definer strategy chosen to match existing RPC patterns, default SECURITY INVOKER + RLS-respecting). Services call RPCs. *Trade-off:* small additive migration + must follow existing RPC/security style; gives real atomicity and clear errors.
2. **Server-action compensating writes (rejected).** Multi-step PostgREST writes with manual rollback. No migration, but not truly atomic / can leave partial state; conflicts with guardrail 8.

**Decision:** Approach 1 (additive RPC migration), aligned with guardrails 8/10/11/12.

## How it gets built (decided / proposed calls)

- **Foundation:** extract shared session resolver used by both `actions.ts` and `session.ts`; add `lib/supabase` browser/server client helpers as needed (`getDb()` browser singleton already exists) plus `lib/services/{client,query,errors,mappers}.ts`. `query.ts` provides a small shared client cache/hook (invalidate/refetch) consistent with existing exam `_lib/query.ts` pattern or a minimal local equivalent — no new dep. `lib/validations/student.ts` owns zod schemas.
- **Student service (`lib/services/students.ts`):** typed functions take a Supabase client (`Database`-typed) and return UI DTOs (`lib/types/erp.ts`). Read list via `v_students_current` with server-side filters/pagination/count. Detail joins addresses/guardians/enrollment. Status/display mapping is explicit (incl. preserving `discontinued` when not user-changed). Unsupported UI fields are not written.
- **Mutations:** `createStudent` -> RPC (creates student + address/guardian + initial enrollment as provided). `updateStudent` -> table updates (scoped). `promoteStudent` / `transferStudent` / `changeDivision` -> RPCs that insert new enrollment + mark prior enrollment completed/promoted as per schema; resolve semester/section IDs by natural keys; surface uniqueness/conflict errors friendly. Status changes -> constrained update.
- **UI wiring:** `app/principal-dashboard/students/page.tsx` and `[id]` client use student hooks/service calls; keep markup/dialogs. Add skeleton/empty/error states; disable/pend on submit; toast on result; invalidate queries. Remove student-local dependence on `DataProvider` mock state for this slice (DataProvider may remain for unmigrated modules but must not be the source of truth / no silent fallback for students).
- **Auth/RBAC:** keep `requireArea("dashboard")` / `SessionProvider`; gate write controls by `students.write`/read permission; rely on RLS for enforcement. No admin/service-role client for normal student CRUD.
- **DB (additive):** new migration adding only the 3 RPCs (+ any needed indexes none expected). Follow existing migration/RPC style; SECURITY INVOKER by default (per supabase skill) unless a specific definer need is proven; set `search_path` safely; grant execute minimally.

## What’s left to the builder (implementation detail)

- Exact RPC SQL bodies/signatures matching actual column names/constraints (enrollment unique on `(student_id, semester_id)` per migration; handle promotion within same academic year accordingly).
- Exact filter/sort column mapping for `v_students_current` and count query shape.
- Whether to reuse/adapt exam-module query cache or a tiny shared hook in `lib/services/query.ts` (no new package).
- Minimal DataProvider change so other modules keep working while student pages stop using it.
- Test/verification commands to run in this environment (typecheck/lint/build) and any Supabase-local verification available.

## Acceptance (this slice)

- Sign in with real Supabase Auth account; protected routes enforced.
- Student list loads from DB (paginated/filtered) and shows loading/empty/error.
- Create student persists (atomic) and appears after refresh; validation errors shown.
- Edit persists; status change persists.
- Promote/transfer creates correct enrollment history (no lost history) and refresh shows new state.
- Unauthorized role cannot perform/write what RLS forbids (UI hidden + DB denies).
- No mock-data fallback for student module.

## Out of scope (next slices)

Academics/faculty/attendance/exams/results/fees/announcements/documents/users/reports/import/student-portal rewires; removal of all remaining mock data; full E2E matrix.