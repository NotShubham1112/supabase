# YBIT ERP — Frontend ↔ Database Integration Plan

> Status: plan / not yet executed
> Date: 2026-12-10
> Scope: replace every mock-data dependency with typed domain services, Supabase Auth,
> RBAC, and server-side route protection. **Preserve the existing UI. Do not redesign the
> database.**
> First milestone: **Authentication + RBAC + Student Management**, end to end.

---

## 1. Guardrails

1. **No schema redesign.** The 14 migrations in `supabase/migrations/` are the source of
   truth. Only fix a real integration defect with a new, additive migration.
2. **No UI rebuild.** Keep every page, component, layout, route, and visual treatment.
   Changes are limited to data plumbing, auth state, loading/empty/error states, and
   form field mapping.
3. **PostgreSQL is the final authority.** Client-side guards are UX only. RLS, checks,
   and workflow RPCs decide what happens.
4. **No `service_role` key in the browser.** Admin operations (user invites) use a
   server-only client inside a Server Action.
5. **One mock module removed per task.** A file is migrated only when its page no longer
   imports `@/lib/mock-data`, `useData()`, `exam-data`, `@/data/student.json`, or
   `lib/student-portal`.
6. **UI changes use shadcn.** Before writing any new UI, check installed components and
   use the registry:
   - `npx shadcn@latest info` (project is `base-nova`, Base UI, `rsc: true`, lucide).
   - `npx shadcn@latest search @shadcn -q "<need>"`, `view`, `docs`.
   - `npx shadcn@latest add <component>` — never hand-roll dialogs, tables, empty states,
     skeletons, badges, alerts.
   - Prefer blocks (login, settings, dashboard, data table) only where the existing page
     is being replaced; otherwise compose the installed primitives into the existing
     markup. Do not restyle the app.
7. **Next.js 16 conventions.** This project uses `proxy.ts` (not `middleware.ts`), async
   `cookies()`, Server Components, and Server Actions. Read
   `frontend/node_modules/next/dist/docs/` before writing auth plumbing.
8. **Atomic student operations.** Student create, promote, and transfer execute through
   narrowly scoped PostgreSQL RPCs in a single transaction:
   `create_student_with_enrollment`, `promote_student`, `transfer_student`. Never chain
   PostgREST inserts with application-level rollback.
9. **Server-side pagination from day one.** The student list never downloads all
   RLS-visible rows. Filtering, sorting, search, and paging are database queries.
10. **Privileged code is physically separate.** `lib/services/*` is browser-safe;
    `lib/server/*` and `lib/supabase/admin.ts` are server-only. A client component may
    never import a server-only module.
11. **Roles vs primary role.** `primaryRole` drives shell/navigation/landing;
    `roles` (all active assignments) drives authorization. `user_roles.expires_at` is
    fetched and expired assignments are filtered **before** the session is built.
12. **Supabase is the only source of truth.** The frontend never recreates identity,
    permission, relationship, or transaction rules. If the UI and the database disagree,
    the database wins.

---

## 1.1 Current state (audit result)

- The database is complete and validated; `frontend/types/database.ts` is generated.
- `frontend/lib/supabase/client.ts` and `server.ts` exist and compile, but
  `lib/supabase/middleware.ts` is **not wired** and `frontend/proxy.ts` is a no-op.
- Authentication is a localStorage role selector (`ybit-role`); no Supabase session is
  used. `app/page.tsx` and every `RoleGate` read that localStorage value.
- All dashboard/accountant/examination pages render from `useData()`, which seeds
  `lib/mock-data/*` into React state. Writes mutate that state only.
- `/examination-dept` is partially wired: `_lib/db/students.ts` queries Supabase, but
  against the **old** table shape (`students.dept_id`, `marks`, `results`,
  `promotion_log`), so it fails against the canonical schema. Other exam pages still use
  `components/examination-dept/exam-data.ts`.
- The student portal renders `frontend/data/student.json`; `lib/student-portal/store.tsx`
  and `app/student-dashboard/data.json` are unused.
- No page imports `@/lib/mock-data` outside the files listed in §3 (verified by grep).
  `components/app-sidebar.tsx`, `components/site-header.tsx`, and
  `components/dashboard/dashboard-guard.tsx` are duplicate/unused variants.
- Doc correction: `docs/database/relationships.md` says `student_enrollments` is unique on
  `(student_id, academic_year_id)`. The migration only defines
  `unique (student_id, semester_id)`. Promotion may therefore create a second enrollment
  in the same academic year (odd→even); design against the migration, and fix the doc.

---

## 2. Target architecture

### 2.1 Route/role map

| DB role code | Area | UI role today | Default route |
|---|---|---|---|
| `SUPER_ADMIN` | all | `Administrator` + `isSuperAdmin` | `/dashboard` |
| `PRINCIPAL` | dashboard (read/oversight) | `Principal` | `/dashboard` |
| `ADMINISTRATOR` | dashboard | `Administrator` | `/dashboard/students` |
| `FACULTY` | dashboard subset | `Faculty` | `/dashboard/timetable` |
| `ACCOUNTANT` | accountant + fee pages | `Accountant` | `/accountant` |
| `EXAMINATION_OFFICER` | examination-dept + exam/result pages | **new** `ExaminationOfficer` | `/examination-dept` |
| `STUDENT` | student-dashboard | **new** `Student` | `/student-dashboard` |

A user may hold several roles. `primaryRole` is the first by precedence:
`SUPER_ADMIN → PRINCIPAL → ADMINISTRATOR → ACCOUNTANT → EXAMINATION_OFFICER → FACULTY → STUDENT`.
`roles` (the full set) drives permissions; the UI role only drives shell/nav.

### 2.2 Auth flow

```
proxy.ts
  └─ updateSession(request)              refresh cookies, optimistic redirect
       ├─ no user on protected path → /login?next=…
       └─ user on /login            → /dashboard (client resolves default)

server layout (dashboard | accountant | examination-dept | student)
  └─ requireArea(area)                  getUser() + profiles + user_roles
       └─ redirect to primary default route when not allowed

Server Actions (lib/auth/actions.ts)
  ├─ signIn  → verify → load profile/roles → set cookies → redirect
  └─ signOut → auth.signOut() → redirect /login
```

`proxy` performs no DB role query (Next 16 guidance: optimistic checks only). The
authoritative check is the server layout + RLS on every request.

### 2.3 Data flow

All reads and writes go through `lib/services/*`; components never call
`supabase.from(...)` directly.

```
Page (client)                     Page (server, rare)
  useStudentsQuery()                 listStudents(db, params)
        │                                  │
        └──── lib/services/<domain>.ts ────┘
                     │
              Supabase browser client (JWT, RLS)
                     or server client (cookies, RLS)
```

- Services take `SupabaseClient<Database>` as the first argument and return UI DTOs.
- `lib/services/query.ts` is the shared client cache (extracted from
  `app/examination-dept/_lib/query.ts`): `useErpQuery`, `invalidateErpQueries`.
- Mutations return `{ ok: true, data } | { ok: false, message, code? }` and invalidate the
  affected query keys. Pages keep their existing `toast.success/error` calls.
- RLS errors are mapped to friendly messages in `lib/services/errors.ts`.

### 2.4 Types

- `frontend/lib/types/erp.ts` — UI DTOs currently in `lib/mock-data/types.ts`
  (`Student`, `Faculty`, `Department`, `Course`, `Subject`, `AcademicYear`,
  `TimetableEntry`, `AttendanceRecord`, `Examination`, `ExaminationSubjectSchedule`,
  `Result`, `FeeStructure`, `StudentFeeLedger`, `Payment`, `Announcement`,
  `DocumentRecord`, `UserRecord`, `StudentEnrollment`) plus new
  `Session`, `UserRoleCode`, `Permission`.
- `frontend/types/database.ts` — generated Supabase types (do not edit by hand).
- `lib/types/erp.ts` is the only type import for pages after a module lands.
- Status string unions stay UI-friendly (`"Active"`, `"Paid"`, `"Present"`); mappers
  translate to/from DB enums.

### 2.5 Service layout

```
lib/services/
  client.ts          getDb() browser singleton guard
  query.ts           shared cache/hook (moved from exam-dept/_lib/query.ts)
  errors.ts          PostgREST/RLS → message
  mappers.ts         enum/date/name helpers
  students.ts        list/get/create/update/archive/promote/transfer/changeDivision
  academics.ts       departments, courses, subjects, course_subjects, academic_years
  semesters.ts       semesters, class_sections, active-year
  faculty.ts         faculty, faculty_departments, workload
  timetable.ts       slots, entries
  attendance.ts      sessions, records, v_attendance_summary
  examinations.ts    exams, subjects, results, workflow RPCs
  fees.ts            structures, items, assignments, installments, payments, reversals
  announcements.ts   announcements + targets + reads
  documents.ts       metadata + storage upload
  users.ts           profiles + user_roles (server actions for auth admin)
  reports.ts         v_dashboard_counts, v_faculty_workload, v_exam_results,
                     v_student_fee_balances
  settings.ts        read-only institution config; local display preferences
  imports.ts         student import RPCs
lib/auth/
  actions.ts  session.ts  roles.ts  permissions.ts  guards.ts
lib/supabase/
  client.ts  server.ts  admin.ts  env.ts  proxy.ts
```

---

## 3. Mock-data / local-state dependency inventory (every occurrence)

### 3.1 Direct `@/lib/mock-data` imports (31)

| File | Import | Replace with |
|---|---|---|
| `app/page.tsx` | `getStoredRole` | `getSession()` (server) or `SessionProvider` + `resolveDefaultRoute` |
| `app/accountant/page.tsx` | `Payment` type | `lib/types/erp` + `useFeeLedger` |
| `app/accountant/documents/page.tsx` | `DocumentRecord` | `lib/types/erp` + `useDocuments` |
| `app/accountant/fees/collection/page.tsx` | `Payment` | `lib/types/erp` + `useFeeLedger` |
| `app/accountant/students/[studentId]/page.tsx` | `Student` | `lib/types/erp` + `useStudent` |
| `app/dashboard/academic-years/page.tsx` | `AcademicYear` | `lib/types/erp` + `useAcademicYears` |
| `app/dashboard/announcements/page.tsx` | `Announcement` | `useAnnouncements` |
| `app/dashboard/attendance/page.tsx` | `AttendanceRecord` | `useAttendance` |
| `app/dashboard/courses/page.tsx` | `Course` | `useCourses` |
| `app/dashboard/departments/page.tsx` | `Department` | `useDepartments` |
| `app/dashboard/documents/page.tsx` | `DocumentRecord` | `useDocuments` |
| `app/dashboard/examinations/page.tsx` | `Examination`, `ExaminationSubjectSchedule` | `useExaminations` |
| `app/dashboard/faculty/page.tsx` | `Faculty` | `useFaculty` |
| `app/dashboard/fees/page.tsx` | `FeeStructure`, `Payment`, `StudentFeeLedger` | `useFees` |
| `app/dashboard/results/page.tsx` | `Result`, `ExaminationSubjectSchedule` | `useResults` |
| `app/dashboard/settings/page.tsx` | `useData` (AY/courses/depts/subjects) | `useAcademicsLookup` + local prefs |
| `app/dashboard/students/page.tsx` | `Student`, `StudentEnrollment` | `useStudents` |
| `app/dashboard/students/[id]/student-detail-client.tsx` | `Student`, `StudentEnrollment` | `useStudent(id)` |
| `app/dashboard/subjects/page.tsx` | `Subject` | `useSubjects` |
| `app/dashboard/timetable/page.tsx` | `TimetableEntry` | `useTimetable` |
| `app/dashboard/users/page.tsx` | `UserRecord` | `useUsers` (server actions for invites) |
| `components/erp/data-context.tsx` | all seeds/types | **delete**; replace with `SessionProvider` + domain hooks |
| `components/erp/role-context.tsx` | `Role`, `getStoredRole`, `roleStorageKey` | `SessionProvider` + `useRole()` shim |
| `components/login-form.tsx` | `Role` | `signIn` Server Action + `UserRoleCode` |
| `components/nav-user.tsx` | `roleDescriptions` | `lib/auth/roles` labels; real profile from session |
| `components/dashboard/nav-user.tsx` | `roleDescriptions` | same |
| `components/site-header.tsx` (unused duplicate) | `academicYearsSeed` | delete file |
| `components/dashboard/site-header.tsx` | `academicYearsSeed` | `useActiveAcademicYear` |
| `components/accountant/layout/accountant-site-header.tsx` | `academicYearsSeed` | `useActiveAcademicYear` |
| `components/examination-dept/site-header.tsx` | `academicYearsSeed` | `useActiveAcademicYear` |
| `lib/accountant/store.tsx` | `Payment`, `StudentFeeLedger`, `useData` | rewrite on `useFees` + `post_fee_payment` |
| `types/accountant/index.ts` | `import("@/lib/mock-data").Student` | `lib/types/erp` |

### 3.2 `useData()` consumers without a direct mock import

| File | Fields consumed | Target hook |
|---|---|---|
| `app/dashboard/page.tsx` | students, faculty, departments, courses, attendance, payments, feeStructures, examinations, announcements, results, academicYears | `useDashboardCounts` (views) |
| `app/dashboard/reports/page.tsx` | students, faculty, departments, courses, subjects, academicYears, attendance, examinations, results, fees | `useReports` (views + RPC aggregates) |
| `app/dashboard/students/[id]/student-detail-client.tsx` | students, departments, courses, academicYears, enrollments, attendance, results, payments, documents | `useStudent(profile)` |
| `app/accountant/page.tsx` | via `useAccountantStore` | `useFeeLedger` |
| `app/accountant/fees/**` | via `useAccountantStore` | `useFeeLedger` |
| `app/accountant/reports/**` | via `useAccountantStore` | `useFeeLedger` |
| `app/accountant/students/**` | via `useAccountantStore` | `useFeeLedger` |
| `app/accountant/documents/page.tsx` | documents, students | `useDocuments`, `useStudents` |
| `app/dashboard/faculty/page.tsx` | timetable, documents | `useFaculty`, `useTimetable`, `useDocuments` |
| `app/dashboard/subjects/page.tsx` | courses, faculty, students, timetable, attendance, examinations | `useSubjects` + counts |
| `app/dashboard/courses/page.tsx` | departments, subjects, students, faculty | `useCourses` |
| `app/dashboard/departments/page.tsx` | students, faculty, courses, subjects | `useDepartments` |
| `app/dashboard/academic-years/page.tsx` | students | `useAcademicYears` |
| `app/dashboard/attendance/page.tsx` | courses, subjects, departments, academicYears, timetable, faculty | `useAttendance` |
| `app/dashboard/timetable/page.tsx` | departments, courses, subjects, faculty, academicYears | `useTimetable` |
| `app/dashboard/examinations/page.tsx` | courses, departments, academicYears, subjects, faculty | `useExaminations` |
| `app/dashboard/results/page.tsx` | examinations, examSchedules, students, courses, subjects, academicYears | `useResults` |
| `app/dashboard/fees/page.tsx` | courses, academicYears | `useFees` |
| `app/dashboard/announcements/page.tsx` | departments | `useAnnouncements` |
| `app/dashboard/documents/page.tsx` | students, faculty | `useDocuments` |
| `app/dashboard/users/page.tsx` | departments, faculty | `useUsers` |
| `app/dashboard/settings/page.tsx` | academicYears, courses, departments, subjects | `useAcademicsLookup` |
| `app/accountant/layout.tsx` | `DataProvider` | `SessionProvider` only |
| `app/dashboard/layout.tsx` | `RoleProvider`, `DataProvider` | `SessionProvider` |
| `app/examination-dept/layout.tsx` | `RoleProvider`, `DataProvider` | `SessionProvider` |

### 3.3 Other local/mock data layers

| File | What it is | Action |
|---|---|---|
| `lib/mock-data/types.ts` | UI types | move to `lib/types/erp.ts` |
| `lib/mock-data/students.ts` | 1 student seed | delete after Phase 1 |
| `lib/mock-data/faculty.ts` | 1 faculty seed | delete after Phase 3 |
| `lib/mock-data/academics.ts` | dept/course/subject/AY seeds | delete after Phase 2 |
| `lib/mock-data/enrollments.ts` | enrollment seed | delete after Phase 1 |
| `lib/mock-data/operations.ts` | timetable/attendance/exams/results/fees/comms/users seeds | delete after Phase 4/5 |
| `lib/mock-data/roles.ts` | 4 UI roles + localStorage | delete after Phase 0 |
| `lib/mock-data/index.ts` | re-exports | delete last |
| `lib/student-portal/store.tsx` | unused localStorage portal store | delete (verify no imports) |
| `app/student-dashboard/data.json` | unused 615-line duplicate of `data/student.json` | delete |
| `frontend/data/student.json` | hardcoded PII (already redacted) | replace with `useStudentPortal` |
| `components/examination-dept/exam-data.ts` | depts/years/students mocks | delete after Phase 6 |
| `app/examination-dept/_lib/db/students.ts` | legacy queries (`students.dept_id`, `marks`, `results`, `promotion_log`) | repoint to canonical tables/`v_exam_students` in Phase 6 |
| `app/dashboard/settings/page.tsx` | localStorage `ybit.settings.v1` | keep display prefs; institution settings read-only until §8 decision |
| `components/app-sidebar.tsx`, `components/site-header.tsx` | unused duplicates | delete |

---

## 4. Phase 0 — Foundations (auth, RBAC, clients, types)

### Task 0.1 — Move UI types

**Files:** create `frontend/lib/types/erp.ts`, delete `frontend/lib/mock-data/types.ts` after
all importers move.
**Steps:**
1. Copy `lib/mock-data/types.ts` to `lib/types/erp.ts` unchanged, except add:
   ```ts
   export type UserRoleCode =
     | "SUPER_ADMIN" | "PRINCIPAL" | "ADMINISTRATOR" | "FACULTY"
     | "ACCOUNTANT" | "EXAMINATION_OFFICER" | "STUDENT"
   export type Session = {
     userId: string
     email: string
     fullName: string
     roles: UserRoleCode[]
     primaryRole: UserRoleCode
   }
   ```
2. Add `lib/mock-data/types.ts` re-export shim `export * from "@/lib/types/erp"` so the
   tree still compiles during migration.
**Verify:** `npx tsc --noEmit`.

### Task 0.2 — Supabase env + clients

**Files:** `lib/supabase/env.ts` (new), `client.ts`, `server.ts`, `admin.ts` (new),
`proxy.ts` (new; move `middleware.ts` content), `frontend/proxy.ts`.

**Steps:**
1. `env.ts`:
   ```ts
   export function publicEnv() {
     const url = process.env.NEXT_PUBLIC_SUPABASE_URL
     const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
     if (!url || !key) throw new Error("Supabase public env is not configured")
     return { url, key }
   }
   export function serviceRoleEnv() { /* throws if missing; server-only */ }
   ```
2. `client.ts` — keep `createClient()` but use `publicEnv()`; memoize in a module
   singleton so browser client is not recreated per call.
3. `server.ts` — keep `createClient()` with `cookies()`; add `getUser()` cached helper.
4. `admin.ts` — `createClient(url, SERVICE_ROLE_KEY, { auth: { persistSession: false } })`.
   Add `import "server-only"`. Never import from a client component.
5. Rename `lib/supabase/middleware.ts` → `lib/supabase/proxy.ts` (keep
   `updateSession`). Wire it in root `frontend/proxy.ts`:
   ```ts
   import { updateSession } from "@/lib/supabase/proxy"
   export async function proxy(request: NextRequest) { return updateSession(request) }
   ```
6. Cookie rules: for `/login` and `/auth/*`, do not redirect. For protected prefixes
   (`/dashboard`, `/accountant`, `/examination-dept`, `/student-dashboard`), redirect
   unauthenticated users to `/login?next=<path>`.
**Verify:** `npm run build`; manual: unauthenticated `/dashboard` → `/login`.

### Task 0.3 — Role constants, permissions, guards

**Files:** `lib/auth/roles.ts`, `lib/auth/permissions.ts`, `lib/auth/session.ts`,
`lib/auth/guards.ts`.

**Steps:**
1. `roles.ts`:
   ```ts
   export const ROLE_LABELS: Record<UserRoleCode, string> = { … }
   export const ROLE_PRECEDENCE: UserRoleCode[] = [ … ]
   export function primaryRole(roles: UserRoleCode[]): UserRoleCode
   export function uiRole(role: UserRoleCode): "Principal" | "Administrator" | "Faculty" | "Accountant" | "ExaminationOfficer" | "Student"
   export function defaultRouteFor(role: UserRoleCode): string
   export function areaRoles(area: "dashboard" | "accountant" | "examination" | "student"): UserRoleCode[]
   ```
   Area map:
   - `dashboard`: all except `STUDENT` (examination officer included for exam/result pages;
     the page-level `RoleGate` still narrows).
   - `accountant`: `ACCOUNTANT`, `PRINCIPAL`, `ADMINISTRATOR`, `SUPER_ADMIN`.
   - `examination`: `EXAMINATION_OFFICER`, `ADMINISTRATOR`, `SUPER_ADMIN`.
   - `student`: `STUDENT`, `SUPER_ADMIN`.
2. `permissions.ts` — mirror `docs/database/security.md`:
   ```ts
   export type Permission =
     | "students.read" | "students.write" | "students.import"
     | "academics.write" | "faculty.write" | "timetable.write"
     | "attendance.write" | "exams.write" | "results.publish"
     | "fees.write" | "fees.post" | "announcements.write"
     | "documents.upload" | "documents.delete" | "users.manage"
     | "reports.read" | "audit.read"
   export function can(roles: UserRoleCode[], permission: Permission): boolean
   ```
   Keep it data-driven with a `Record<Permission, UserRoleCode[]>`; unit-test against the
   matrix.
3. `session.ts`:
   ```ts
   export const getSession = cache(async (): Promise<Session | null> => { … })
   export async function requireSession(): Promise<Session>
   ```
   Query: `profiles.select("id,email,full_name,status,user_roles(roles(code))").eq("id", user.id).single()`.
   Reject `status !== "active"`; filter expired `user_roles`.
4. `guards.ts`:
   ```ts
   export async function requireArea(area: Area): Promise<Session>  // redirect to default route
   export async function requirePermission(p: Permission): Promise<Session> // redirect or forbidden
   ```
5. Unit tests (`lib/auth/roles.test.ts`): precedence, area map, default routes.
**Verify:** `npx tsc --noEmit`; tests.

### Task 0.4 — Login/logout Server Actions

**Files:** `lib/auth/actions.ts` (new), `components/login-form.tsx`,
`components/nav-user.tsx`, `components/dashboard/nav-user.tsx`, `app/login/page.tsx`.

**Steps:**
1. `"use server"` actions:
   ```ts
   export type AuthState = { error?: string } | undefined
   export async function signIn(_: AuthState, formData: FormData): Promise<AuthState>
   export async function signOut(): Promise<void>
   ```
   `signIn`: Zod-validate `email`/`password`; `signInWithPassword`; load session; if no
   active role → `signOut()` + error; else `redirect(defaultRouteFor(primaryRole))`.
   `signOut`: `supabase.auth.signOut()` → `redirect("/login")`.
2. `login-form.tsx` — keep the exact layout. Remove the role `Select` (roles come from
   the database), keep email/password with `Field`/`FieldGroup`, submit via
   `useActionState(signIn, undefined)`, show `state.error` with `FieldError` or `Alert`,
   disable the button while pending with `Spinner`.
3. Login page copy: replace “Select role and sign in” with “Sign in to continue”.
4. `nav-user.tsx` — replace hardcoded `displayName`/`roleEmails` and `roleDescriptions`
   with session profile data; wire the existing `LogOutIcon` item to `signOut`.
   Apply to both `components/nav-user.tsx` and `components/dashboard/nav-user.tsx`
   (the latter is the dashboard shell).
5. Add a `/auth/signout` route only if a POST form is preferred; otherwise call the action.
**Verify:** sign in with each seeded account; wrong password shows error; no role →
error; logout returns to `/login`.

### Task 0.5 — Session provider replaces localStorage roles

**Files:** `components/auth/session-provider.tsx` (new), `components/erp/role-context.tsx`
(rewrite or delete), `app/layout.tsx`, `app/dashboard/layout.tsx`,
`app/accountant/layout.tsx`, `app/examination-dept/layout.tsx`,
`app/student-dashboard/page.tsx`, `app/page.tsx`.

**Steps:**
1. `SessionProvider` receives `session: Session` from the server layout and exposes
   `useSession()`; `useRole()` becomes a compatibility shim returning
   `{ role: uiRole(session.primaryRole), setRole: noop }` so existing components compile.
2. `app/dashboard/layout.tsx`:
   ```tsx
   export default async function DashboardLayout({ children }) {
     const session = await requireArea("dashboard")
     return <SessionProvider session={session}>…existing shell…</SessionProvider>
   }
   ```
   Remove `DataProvider`.
3. Same for accountant (`requireArea("accountant")`) and examination-dept
   (`requireArea("examination")`).
4. `app/page.tsx` — server component: `const s = await getSession()`; redirect to
   `defaultRouteFor(s.primaryRole)` or `/login`.
5. `app/student-dashboard/page.tsx` — wrap the existing client content in a server
   component that calls `requireArea("student")` and passes the student profile down.
6. Delete `lib/mock-data/roles.ts` and the old `role-context.tsx` body.
**Verify:** localStorage `ybit-role` no longer affects routing; a forged localStorage value
does nothing.

### Task 0.6 — Route/area guards and `RoleGate`

**Files:** `components/erp/role-gate.tsx`, `components/erp/dashboard-guard.tsx`,
`components/dashboard/dashboard-guard.tsx`, page-level `RoleGate` usages.

**Steps:**
1. Rewrite `RoleGate` to accept either UI roles or permissions:
   ```tsx
   <RoleGate allow={["Principal","Administrator"]}>…
   <RoleGate permission="students.write">…
   ```
   It reads `useSession()`, checks `can(...)`, and renders the existing fallback
   (redirect to the caller's default route).
2. Keep the existing `allow` arrays for the first pass so page markup does not change;
   switch pages to `permission` as each domain lands.
3. Delete the duplicate `components/dashboard/dashboard-guard.tsx`; keep one.
4. Update `dashboard/page.tsx` to use `permission="reports.read"` instead of the
   Principal-only guard (DB grants oversight to Principal/Administrator).
**Verify:** direct URL access by the wrong role redirects; hiding buttons is not the only
control (RLS still blocks).

### Task 0.7 — Navigation and headers

**Files:** `lib/erp/navigation.ts`, `components/dashboard/app-sidebar.tsx`,
`components/accountant/layout/accountant-sidebar.tsx`,
`components/examination-dept/examination-sidebar.tsx`,
`components/dashboard/site-header.tsx`,
`components/accountant/layout/accountant-site-header.tsx`,
`components/examination-dept/site-header.tsx`.

**Steps:**
1. Extend `Role` → `UiRole` with `ExaminationOfficer` and `Student`; add nav groups:
   - ExaminationOfficer → `/examination-dept` (Students, Course Selection, Marks Entry,
     Seat Allotment, Reports, Analytics).
   - Student → `/student-dashboard` only.
2. `navByRole` keyed by `UiRole`; `getDefaultRoute` uses `defaultRouteFor`.
3. Replace `academicYearsSeed` in all three headers with
   `useActiveAcademicYear()` (`academic_years` where `is_active`, memoized). The selector
   becomes read-only if the user lacks `academics.write`; selecting a non-active year can
   remain a local filter where the page supports it.
4. Delete the unused `components/app-sidebar.tsx` and `components/site-header.tsx`.
**Verify:** nav renders per role; active year comes from the DB; no seed imports.

### Task 0.8 — shadcn UI primitives for auth

**Files:** `frontend/components/ui/*` as needed.

**Steps:**
1. `npx shadcn@latest info` and list `components/ui`.
2. Add only what is missing: `alert`, `spinner`, `field` (already present), `empty`,
   `skeleton`, `table` (present), `progress` (for import).
3. If a login block is used, pick `@shadcn` explicitly and keep the current two-column
   marketing layout. Do not install a whole template.
4. Re-read added files and fix composition (groups, titles, `render` vs `asChild` for
   Base UI).
**Verify:** `npm run lint`; login page visually unchanged except the removed role field.

---

## 5. Phase 1 — Student Management (first vertical slice)

### Task 1.1 — `lib/services/students.ts`

**Exact interface:**
```ts
export type StudentListParams = {
  query?: string; departmentId?: string; courseId?: string; academicYearId?: string
  semester?: number; status?: Student["status"] | "all"; page?: number; pageSize?: number
}
export type StudentProfile = Student & {
  address?: { permanent?: string; current?: string }
  guardian?: { name: string; relation: string; phone: string; email?: string }
  enrollment?: StudentEnrollment
}
export async function listStudents(db: Db, p: StudentListParams): Promise<{ rows: Student[]; total: number }>
export async function getStudent(db: Db, id: string): Promise<StudentProfile | null>
export async function createStudent(db: Db, input: StudentCreateInput): Promise<Student>
export async function updateStudent(db: Db, id: string, input: StudentUpdateInput): Promise<Student>
export async function setStudentStatus(db: Db, id: string, status: Student["status"]): Promise<void>
export async function promoteStudent(db: Db, id: string, target: { academicYearId: string; semesterId: string; sectionId: string; rollNumber: string }): Promise<void>
export async function changeDivision(db: Db, enrollmentId: string, sectionId: string, rollNumber: string): Promise<void>
export async function transferCourse(db: Db, id: string, target: { courseId: string; semesterId: string; sectionId: string; academicYearId: string; rollNumber: string }): Promise<void>
```

**Mapping rules:**
- Read list from `v_students_current`; it already exposes latest enrollment, course,
  department, division, semester, roll.
- `Student.id = student_id`, `studentId = prn`, `prn = prn`, `firstName/lastName`,
  `email`, `phone`, `status` via `current_status` title-case, `course/department`,
  `semester`, `division`, `rollNumber`, `academicYear` from `academic_years.name`.
- Address: `student_addresses` (`permanent` → `address`), joined only in `getStudent`.
- Guardian: `guardians where is_primary` (or first by relation).
- Create is **three inserts**: `students` → `student_addresses` → `guardians`; then
  `student_enrollments` if course/semester/division provided. Use `roll_number = prn`
  fallback; `prn` is required and unique.
- Promotion inserts a **new** `student_enrollments` row with `promoted_from_id`, status
  `promoted`, and updates the prior row to `completed` (never overwrite history). Resolve
  the target `semesters` row by `(academic_year_id, course_id, number)` and
  `class_sections` by `(semester_id, division)`.
- Status mapping: `Active→active`, `Inactive→inactive`, `Graduated→graduated`,
  `Withdrawn→withdrawn`, `discontinued→Inactive` (display only; preserve the original
  value when the user does not change status so a discontinued student is not silently
  reactivated).
- Enrollment status mapping: `Enrolled→enrolled`, `Promoted→promoted`,
  `Completed→completed`, `Withdrawn→withdrawn`, `discontinued→Withdrawn`.
- `Student.dateOfBirth` is `date | null`; the UI expects a string — map `""` → `""`.
- Fields with **no DB column** (`aadhaarNumber`, `panNumber`, `religion`,
  `casteCategory`, `admissionType`, `ssc`, `hsc`, `fatherName`, …) are not read/written.
  Detail pages must not fake them; render “Not recorded” where the column is absent.
- Multi-row creates (`students` + address + guardian + enrollment) are **not atomic**
  through PostgREST. Either (a) add a narrowly-scoped `create_student` RPC, or (b) run
  them in a Server Action and delete the student row if a later insert fails. Prefer (b)
  first; record the decision.

**Tests:** mapper round-trips; create input validation (PRN required, valid email);
promotion selects the next semester; status mapping; RLS error mapping for non-admin
writes.

### Task 1.2 — `useStudents` hook

**Files:** `lib/services/students.client.ts` (or `students.hooks.ts`).

```ts
export function useStudents(params: StudentListParams) { … } // useErpQuery keyed
export function useStudent(id: string) { … }
export function useStudentMutations() { … } // returns async functions + invalidate
```

### Task 1.3 — Student list page

**File:** `app/dashboard/students/page.tsx` (and only the data/mutation parts).

**Steps:**
1. Replace `useData()` destructuring with `useStudents({ query, departmentId, courseId,
   academicYearId, semester, status })` and `useDepartments/useCourses/useAcademicYears`
   lookups.
2. Replace `setStudents` / `setStudentEnrollments` mutations with service calls:
   `save()` → `createStudent` or `updateStudent` + enrollment upsert.
   `promote()` → `promoteStudent`; `markGraduated()` → `setStudentStatus`.
   `withdraw()`, `changeDivision()`, `transferCourse()` → service methods.
3. Keep the table, dialogs, `RoleGate`, CSV export, and toasts. Add `Skeleton` rows while
   loading and an `Empty` state when the filter yields nothing.
4. Change the outer guard to `<RoleGate permission="students.read">`; wrap create/edit/
   promote actions with `<RoleGate permission="students.write">` so buttons disappear for
   read-only roles (still enforced by RLS).
5. Add server-side pagination (page/pageSize) if the list exceeds 200 rows; otherwise
   keep the existing client filter and cap at the RLS-visible set.
**Verify:** list matches `v_students_current`; create/edit/promote/withdraw persist after
reload; faculty sees only accessible students; accountant cannot write.

### Task 1.4 — Student detail page

**Files:** `app/dashboard/students/[id]/page.tsx`,
`app/dashboard/students/[id]/student-detail-client.tsx`.

**Steps:**
1. `page.tsx` (server) loads `getStudent(id)` via the server client and passes it down;
   `notFound()` when missing or RLS-hidden.
2. Client component uses `useStudent(id)` for refresh + mutations; tabs:
   overview/personal/guardians/enrollment/attendance/results/fees/documents.
3. Map attendance via `v_attendance_summary`/`attendance_records`, results via
   `v_exam_results`, fees via `v_student_fee_balances`, documents via `documents`.
4. Replace `setStudents` updates with `updateStudent`; division/course changes with the
   service methods. Keep the same fields/dispositions; render “—” for unmapped columns.
**Verify:** deep link works; 404 for an inaccessible student; edits persist.

### Task 1.5 — Enrollments and promotion UI

**Files:** `app/dashboard/students/page.tsx` (promotion dialog),
`lib/services/students.ts`.

**Steps:**
1. Resolve the next semester from `semesters` (course + next number + active/upcoming
   academic year). If none exists, show a clear toast (“Create the next semester first”).
2. Division must map to an existing `class_sections` row; offer only existing divisions.
3. Roll number defaults to the current one; uniqueness is per `(section_id, roll_number)` —
   surface the constraint error as “Roll number already used in this section.”
4. Promotion writes the new enrollment and marks the previous `completed`; the list
   immediately shows the new semester.
**Verify:** promote a seeded student twice; history rows remain; RLS rejects faculty.

### Task 1.6 — Student tests + acceptance

**Files:** `lib/services/students.test.ts`, `e2e/students.spec.ts` (Playwright).

**Tests:**
- Unit: list mapping, status enum mapping, create/promotion payloads, error mapping.
- E2E: sign in as `admin@ybit.edu` → students → create → edit → promote → withdraw;
  sign in as `faculty@ybit.edu` → write controls absent and a direct write is denied;
  sign in as `accounts@ybit.edu` → read-only.
**Commit:** `feat(students): wire student management to Supabase`.

---

## 6. Phase 2 — Academic configuration

Order matters: departments → courses → subjects → academic years/semesters.

### Task 2.1 — `lib/services/academics.ts`

Functions:
```ts
listDepartments(db): Promise<Department[]>
createDepartment/updateDepartment/setDepartmentStatus
listCourses(db, { departmentId? }): Promise<Course[]>
createCourse/updateCourse/setCourseStatus
listSubjects(db, { courseId?, semester?, departmentId? }): Promise<Subject[]>
createSubject(input & { courseId, semesterNumber })/updateSubject/deleteSubject
listAcademicYears(db): Promise<AcademicYear[]>
createAcademicYear/updateAcademicYear/setActiveAcademicYear
listSemesters(db, { academicYearId, courseId }): Promise<Semester[]>
listSections(db, { semesterId }): Promise<ClassSection[]>
```

Mapping notes:
- `Department`: `code`, `name`, `short_name`→`code` label, `hod_faculty_id` → HOD name via
  `faculty`, `status` title-case. UI `email/phone/officeLocation`: only email/phone exist;
  office location has no column → “—”.
- `Course`: `department_id` join for name; `duration_years`, `total_semesters`,
  `intake_capacity`, `degree_type`, `status`. The CHECK
  `total_semesters = duration_years * 2` must be enforced in the form before submit.
- `Subject`: `code`, `name`, `department_id`, `credits`, `subject_type`,
  `theory_hours`, `practical_hours`, `is_active`. The UI’s `course`/`semester`/`faculty`
  come from `course_subjects` and `faculty_subject_assignments`; one subject can belong to
  several courses, so the list row shows the selected course’s mapping and the form writes
  `subjects` + one `course_subjects` row. Faculty assignment is only meaningful through an
  offering; show `—` until an offering exists.
- `AcademicYear`: `name`, `start_date`, `end_date`, `is_active`. The UI fields
  `semesterStartOdd/Even`, `admissionPeriod*`, `status` have no columns → derive or hide.
  Setting active: update all others `is_active=false` first, then the target `true`
  (single-active partial index). Document the two-call, non-transactional window.
- Semesters/sections are read-only config rows; add them through a small admin dialog if
  needed (create `semesters` with `term = odd/even` derived from `number`, and
  `class_sections` per division).

### Task 2.2 — Pages

| Page | Hook | Key edits |
|---|---|---|
| `app/dashboard/departments/page.tsx` | `useDepartments` | replace `useData`, keep table/dialog; counts from `v_dashboard_counts` or per-row `count` queries; delete RESTRICT error → “Department has courses/faculty/students.” |
| `app/dashboard/courses/page.tsx` | `useCourses` | department select from DB; enforce semester/duration check; counts via queries |
| `app/dashboard/subjects/page.tsx` | `useSubjects` | write `subjects` + `course_subjects`; hide faculty column until assigned |
| `app/dashboard/academic-years/page.tsx` | `useAcademicYears` | only one active; disable deactivation of the active year without a replacement; hide unsupported fields |
| `components/**/site-header.tsx` | `useActiveAcademicYear` | already in Phase 0 |

**Acceptance:** create a department → course → subject mapping → academic year; the
student form and timetable now offer the new values.

**Commit:** `feat(academics): wire departments, courses, subjects, years`.

---

## 7. Phase 3 — Faculty

### Task 3.1 — `lib/services/faculty.ts`

```ts
listFaculty(db, { query?, departmentId?, status? }): Promise<Faculty[]>
getFaculty(db, id): Promise<Faculty>
createFaculty/updateFaculty/setFacultyStatus
listFacultyAssignments(db, facultyId): Promise<{ offerings: …; subjects: …; timetable: … }>
```

Mapping:
- `faculty`: `employee_id`, names, `email`, `phone`, `department_id` (primary),
  `designation`, `qualification`, `specialization`, `joining_date`, `employment_type`,
  `status`.
- `faculty_departments` holds additional departments; the UI’s single `department` is the
  primary (`is_primary`).
- `subjects`, `assignedCourses`, `assignedSemesters`, `assignedDivisions` are derived from
  `faculty_subject_assignments` → `subject_offerings` → `semesters/sections`. The edit form
  keeps these arrays but only writes `faculty_subject_assignments` when offerings exist;
  otherwise show an explanatory `Alert`.
- `experience` has no column → derive from `joining_date` or hide.
- `photo` → `profiles.avatar_url`/`faculty` has no photo; hide.

### Task 3.2 — Page

`app/dashboard/faculty/page.tsx`: replace `useData`; use `useFaculty`, `useDepartments`,
`useTimetable`, `useDocuments`; guard writes with `permission="faculty.write"`.
Keep the table, add/edit dialog, and document counts. Unsupported fields become “—”.

**Acceptance:** create/edit faculty; HOD select in departments lists them; faculty role
user can read their own record and assigned workload (`v_faculty_workload`).

**Commit:** `feat(faculty): wire faculty directory to Supabase`.

---

## 8. Phase 4 — Operational workflows

### 4.1 Timetable (`lib/services/timetable.ts`)
- Read `timetable_entries` joined to `timetable_slots`, `classrooms`, `subjects`,
  `faculty`, `class_sections`, `semesters`.
- Map `day_of_week` 1–6 → `Monday…Saturday`; `start/end` from `timetable_slots`.
- On write, resolve `slot_id` by time (create a slot only if an admin confirms), resolve
  `subject_offering_id` for `(subject, semester, course, academic_year)`, and
  `section_id`. Conflicts are enforced by the partial unique indexes; surface 23505 as
  “Faculty/room/section already booked in this slot.”
- Page: `app/dashboard/timetable/page.tsx` (`useTimetable`), replace mock arrays; keep the
  drag/select UI.

### 4.2 Attendance (`lib/services/attendance.ts`)
- Read sessions + records; flatten to `AttendanceRecord` for the existing page:
  `session_date`, `lecture_no`, `subject`, `course`, `semester`, `division`, student name,
  `status` title-case, `markedBy`.
- Marking: upsert `attendance_sessions` (unique offering+section+date+lecture) then upsert
  `attendance_records` (unique session+student). `attendance_record_guard` enforces
  enrollment/section; map its error to “Student is not enrolled in this section.”
- Faculty must be assigned to the offering; RLS enforces it. Read-only after
  `submitted/locked`.
- Page: `app/dashboard/attendance/page.tsx` (`useAttendance`).

### 4.3 Examinations + results (`lib/services/examinations.ts`)
- Read `examinations`, `examination_subjects`, `examination_results`/`v_exam_results`.
- Map `exam_type` enum ↔ UI labels; `status` enum; `divisions` are derived from sections,
  not stored.
- Writes: create exam + subjects (exam officer/admin only). Results are created/updated as
  `draft` by assigned faculty, then `submit_exam_results` → `verify_exam_results` →
  `publish_exam_results`; corrections use `correct_exam_result`. **Never** update
  `examination_results.status` directly.
- Pages: `app/dashboard/examinations/page.tsx`, `app/dashboard/results/page.tsx`.
  Keep the tables/dialogs; replace status transitions with RPC calls and confirmation
  dialogs (`AlertDialog`).

### 4.4 Fees and the accountant module (`lib/services/fees.ts`)
- Reads: `fee_structures` + items + heads, `student_fee_assignments` +
  `v_student_fee_balances`, `fee_installments`, `fee_payments`,
  `fee_payment_allocations`, reversals.
- `StudentFeeLedger` = assignment + `v_student_fee_balances` (allocated − reversed);
  `status` from `fee_status`.
- Payments: **only** `post_fee_payment(...)`; receipts are generated by the RPC/database
  default. Reversals: `reverse_fee_payment(payment_id, reason)`.
- Rewrite `lib/accountant/store.tsx` as `useFeeLedger()` over `fees.ts`; keep the
  `LedgerRow` shape (`prn`, `department`, `mobile`, `gender`, `program`) by joining
  `v_students_current`.
- Pages: `app/dashboard/fees/page.tsx`, every file under `app/accountant/`, and
  `types/accountant/index.ts`. Keep every table/chart/dialog; replace mutations and
  loading states.

### 4.5 Dashboard + reports (`lib/services/reports.ts`)
- `app/dashboard/page.tsx` → `v_dashboard_counts` + small aggregate queries per widget.
- `app/dashboard/reports/page.tsx` → views (`v_students_current`, `v_attendance_summary`,
  `v_exam_results`, `v_student_fee_balances`, `v_faculty_workload`) with the existing
  date/year/department/course filters pushed into queries.
- `app/accountant/reports/**` → `useFeeLedger` aggregates (no separate service).

**Acceptance (Phase 4):** timetable conflict rejected; attendance persists and respects
sections; result workflow blocks publish while drafts remain; payment over-allocation
rejected by RPC; reversal restores balance.

**Commit:** `feat(operations): wire delivery, exams, and fees`.

---

## 9. Phase 5 — Communications, documents, users, settings, import

### 5.1 Announcements (`lib/services/announcements.ts`)
- Map `category`/`priority`/`status` enums; `audience` → one `announcement_targets` row
  (`is_all`, `role_id`, `department_id`, `course_id`, `student_id`, `user_id`).
- `publishDate/expiryDate` → `publish_at/expires_at`; `departmentId` → `department_id`;
  `createdBy` → `author_id`.
- Page: `app/dashboard/announcements/page.tsx`; unread count from `announcement_reads`.
- Faculty/accountant may read targeted announcements; only admin/principal write.

### 5.2 Documents (`lib/services/documents.ts`)
- Metadata insert into `documents` with `owner_type/owner_id` consistency; upload to the
  private `documents` bucket first, then insert metadata with `storage_path`.
- Map `category` to `document_category` (identity/academic/financial/certificate/other);
  the UI’s long list collapses to those five. `size` is derived from `size_bytes`;
  `uploadedOn` from `created_at`.
- Downloads use `createSignedUrl`; deletes are admin-only and must remove storage + row.
- Pages: `app/dashboard/documents/page.tsx`, `app/accountant/documents/page.tsx`.

### 5.3 Users and roles (`lib/services/users.ts` + `lib/auth/user-actions.ts`)
- Read `profiles` + `user_roles(roles(code))` + `students/faculty` linkage.
- Create: Server Action with the **admin** client (`auth.admin.createUser`) guarded by
  `can(roles,"users.manage")`, then insert `profiles`/`user_roles`; RLS still validates
  the session caller. Never ship the service key.
- Edit: update `profiles`/`user_roles`; role changes require `SUPER_ADMIN` (DB guard).
- Status: `user_status`; last login from `auth.users.last_sign_in_at` is not exposed to the
  anon client — show “—” unless a server action aggregates it.
- Page: `app/dashboard/users/page.tsx`; keep the single-Principal rule only as UX (DB does
  not enforce it; if it must be enforced, add a partial unique index — otherwise drop the
  rule).
- Remove `roleStorageKey` remnants.

### 5.4 Settings and audit (`lib/services/settings.ts`)
- Display preferences (theme, density, notification toggles) stay local.
- Institution/academic/finance settings have **no table**. Default: render them read-only
  from `academic_years`/`departments`/`grade_bands`/`fee_heads` and label “Managed in
  database”. Do not keep writing misleading values to `localStorage`.
- If editable settings are required, open a decision gate for a minimal additive
  `app_settings` table + RLS (see §12).
- Add an audit view for `activity_logs` (SUPER_ADMIN/ADMINISTRATOR/PRINCIPAL) using a
  shadcn `Table` + filters; no writes.
- Update `app/accountant/settings/page.tsx`: replace “demo auth / UI-enforced” copy with
  the real session role and area, and reflect the read-only settings policy.

### 5.5 CSV import UI (`lib/services/imports.ts`)
- Follow `docs/import/students-csv-spec.md`:
  `create_student_import_batch` → `validate_student_import` → show row errors from
  `staging.import_errors` (exposed only through the validate RPC result) →
  `commit_student_import`.
- UI: a `Dialog`/`Sheet` launched from the students page, `Upload` + `Table` preview +
  `Alert` for errors + `Progress`; guard with `permission="students.import"`.
- Shadcn: use `Dialog`, `Table`, `Alert`, `Progress`, `Badge`, `Skeleton`; use the
  `@shadcn` registry only.

**Commit:** `feat(admin): wire communications, documents, users, import`.

---

## 10. Phase 6 — Legacy examination module + student portal

### 6.1 Repoint `app/examination-dept/_lib/db/students.ts`
**Before connecting any examination page.** Replace every query:
- `departments` → canonical `departments` (no `slug`; derive slug from `name`/`code`, or
  use `code` in URLs and keep a slug map).
- `students` → `v_exam_students` (already shaped: `id`, `prn`, `roll_no`, `name`,
  `dept_id`, `admission_year`, `current_year`, `current_semester`, `batch`, `status`).
- `marks`/`results` → `examination_results` + `examination_result_corrections` (read
  `v_exam_results`).
- `promotion_log` → `student_enrollments.promoted_from_id`.
- Remove the mock fallback (`examStudents as mockStudents`) and the “Supabase not
  configured” branch; return a typed error instead.
- Department slugs: add a static `code → slug` map for the 6 seeded departments
  (`CSE`, `ECE`, `ME`, `CE`, `EE`, `AIDS` — the current map omits `AIDS`) in
  `_lib/db/students.ts` (no schema change); 404 for unknown codes.
- `StudentStatus` mapping: `active/inactive/left` from `v_exam_students.status`.

### 6.2 Replace `exam-data` mocks
| Page | Replace with |
|---|---|
| `app/examination-dept/students/page.tsx` | `listDepartmentSummaries` (already DB) |
| `...[department]/page.tsx` | `getDepartmentBySlug`, `listStudents` (repoint) |
| `...[year]/students-manager.tsx` | repointed `create/update/promote` |
| `marks-entering/page.tsx` | `useExamResults` + `submit_exam_results` |
| `exam-seat-allotment/page.tsx` | exams/subjects + classrooms; **no seat allocation table** — derive rooms/seats from `classrooms.capacity`, do not persist a fabricated allotment |
| `analytics/page.tsx` | `v_exam_results` aggregates |
| `reports/page.tsx` | `v_exam_results` + `examinations` |
| `course-selection/page.tsx` | `student_enrollments` + `course_subjects`/`subject_offerings` |

Keep `components/examination-dept/*` markup; only swap the data source. Delete
`components/examination-dept/exam-data.ts` when the last page lands.

### 6.3 Student portal
- Replace `frontend/data/student.json` and `app/student-dashboard/data.json` with
  `lib/services/student-portal.ts`:
  `getMyProfile`, `getMyEnrollments`, `getMyAttendance`, `getMyResults`,
  `getMyFees`, `getMyDocuments`, `getMyAnnouncements`.
- Map to `components/student/types.ts` (`StudentData`): admission, personal, family,
  address, education, documents, notifications.
- **Schema gaps:** education history (SSC/HSC), Aadhaar/PAN, caste/religion, admission
  category, form-checked-by have no columns. Show “Not recorded” and omit edit controls;
  do not invent values.
- Documents: real storage upload/`documents` rows + status from metadata; there is no
  per-document verification workflow table, so statuses beyond “uploaded” are not
  available — show upload state and note verification happens in admin.
- Notifications: use targeted `announcements` + `announcement_reads`; there is no
  notifications table.
- Delete `lib/student-portal/store.tsx` if still unused.

**Commit:** `feat(exam,student): repoint legacy data layers to canonical schema`.

---

## 11. Phase 7 — End-to-end acceptance and hardening

### 11.1 E2E matrix (Playwright)

| Actor | Flow |
|---|---|
| `superadmin@ybit.edu` | sign in → users → grant/revoke a role → audit log row |
| `principal@ybit.edu` | dashboard → reports → read-only everywhere |
| `admin@ybit.edu` | department/course/subject/year → student create → enroll → promote → import CSV → announcement → document upload |
| `faculty@ybit.edu` | timetable → attendance mark → exam draft → submit (no verify/publish) |
| `accounts@ybit.edu` | fees → post payment → reverse → reports |
| `exams@ybit.edu` | exam create → verify → publish → correct |
| `student@ybit.edu` | portal → own profile/attendance/results/fees/documents; cannot open `/dashboard` |
| `student2@ybit.edu` | cannot read student1’s rows (`/dashboard/students/<id>` and portal) |

Also assert:
- `anon` cannot read any table/view.
- Forged localStorage role has no effect.
- Direct PostgREST write to `fee_payments`/`examination_results` fails.
- `service_role` key is absent from the client bundle (`grep` the `.next` output).

### 11.2 Hardening checklist
- [ ] `NEXT_PUBLIC_*` contains only URL + anon key; `SUPABASE_SERVICE_ROLE_KEY` is
      server-only and never imported by a client component.
- [ ] PII: student portal masks Aadhaar/PAN/phone as the current mock does; audit log
      snapshots are restricted to 3 roles; no PII in client logs.
- [ ] Seeded password `Ybit@12345` documented as local-only; add a production bootstrap
      note (no shared password).
- [ ] `docs/database/validation.md` gaps reproduced as UI copy, not hidden.
- [ ] Regenerate `frontend/types/database.ts` after any migration.
- [ ] `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npx supabase test db`.

### 11.3 Removal gate
Delete `frontend/lib/mock-data/` only when:
`grep -r "@/lib/mock-data" frontend` returns nothing, `grep -r "useData()" frontend`
returns nothing, and `npm run build` passes.
Then delete `lib/accountant/store.tsx`’s mock typing, `exam-data.ts`,
`app/student-dashboard/data.json`, and the unused duplicate components.

---

## 12. Schema-gap register (decisions required, not redesigns)

| Gap | Impact | Default decision |
|---|---|---|
| No settings table | Settings page cannot persist institution config | Read-only from DB + local display prefs; only add `app_settings` if the product owner requires editing |
| No notifications table | Portal notifications | Use targeted announcements + reads |
| No seat-allotment table | Exam seat allotment | Compute from `classrooms.capacity`; do not persist |
| No education-history columns | Portal SSC/HSC details | “Not recorded”; omit editing |
| No Aadhaar/PAN/caste/religion columns | Student PII sections | “Not recorded”; never fabricate |
| `students` has no separate `studentId` | UI shows studentId + PRN | Use `prn` for both; drop the extra field |
| No per-document verification state | Portal document statuses | Show uploaded/missing only |
| Faculty `experience`/`photo` columns absent | Faculty form | Derive/hide |
| Academic-year term dates absent | Academic year form | Derive from `semesters`/hide |
| `document_category` has 5 values | Documents UI has 10+ labels | Collapse labels into 5 |
| Single-Principal rule not enforced | Users page rule | UX-only unless a partial unique index is approved |

If any default is rejected, add the smallest additive migration, regenerate types, and
record the change in `docs/database/validation.md`.

---

## 13. Execution order and commits

1. `chore(types): extract ERP UI types`
2. `feat(auth): Supabase session, login/logout, role guards`
3. `feat(rbac): permission map and server-side area guards`
4. `feat(students): services, list/detail, enrollment and promotion`
5. `feat(academics): departments, courses, subjects, years`
6. `feat(faculty): directory and workload`
7. `feat(timetable,attendance): delivery workflows`
8. `feat(exams,results): workflow RPCs`
9. `feat(fees): ledger, posting, reversals, accountant module`
10. `feat(comms,documents): announcements, storage, documents`
11. `feat(admin): users, roles, audit, CSV import`
12. `feat(exam-dept,student): repoint legacy layers`
13. `test(e2e): role acceptance matrix`
14. `chore: remove mock-data layer`

Each commit must leave `npm run build` green and the affected module fully on real data.
