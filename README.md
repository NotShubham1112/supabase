# YBIT ERP

Web-based ERP system for YBIT, built with Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, and Supabase.

## Features

- Role-based dashboard (Principal, Administrator, Faculty, Accountant)
- Modules: Students, Faculty & Staff, Departments, Courses, Subjects, Academic Years, Timetable, Attendance, Examinations, Results, Fees & Payments, Announcements, Documents, Reports, User Management, Settings
- Examination Department dashboard (isolated module): department/year/semester student browsing, analytics, course selection, exam seat allotment, reports, and semester-wise marks entry with promotion and credit/pass settings
- Student dashboard route
- Supabase client/server integration scaffold
- Responsive UI with light/dark theme support

## Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript
- **UI:** Tailwind CSS 4, shadcn/ui, Radix/Base UI primitives, Lucide icons
- **Data/UI utilities:** TanStack Table, Recharts, React Hook Form, Zod, date-fns, Sonner
- **Backend services:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`)

## Project Structure

```text
YBIT-s_ERP/
+-- .gitattributes
+-- .gitignore
+-- LICENSE
+-- README.md
+-- package.json                  # Root workspace/dev dependency (shadcn)
+-- package-lock.json
+-- frontend/                     # Next.js application
    +-- .env.example              # Required environment variables
    +-- AGENTS.md
    +-- components.json            # shadcn/ui config
    +-- eslint.config.mjs
    +-- next.config.ts
    +-- package.json
    +-- package-lock.json
    +-- proxy.ts
    +-- tsconfig.json
    +-- app/
    ¦   +-- layout.tsx            # Root layout (theme + toaster)
    ¦   +-- page.tsx              # Redirects to role default route
    ¦   +-- globals.css
    ¦   +-- login/
    ¦   +-- dashboard/
    ¦   ¦   +-- layout.tsx
    ¦   ¦   +-- page.tsx
    ¦   ¦   +-- data.json
    ¦   ¦   +-- academic-years/page.tsx
    ¦   ¦   +-- announcements/page.tsx
    ¦   ¦   +-- attendance/page.tsx
    ¦   ¦   +-- courses/page.tsx
    ¦   ¦   +-- departments/page.tsx
    ¦   ¦   +-- documents/page.tsx
    ¦   ¦   +-- examinations/page.tsx
    ¦   ¦   +-- faculty/page.tsx
    ¦   ¦   +-- fees/page.tsx
    ¦   ¦   +-- reports/page.tsx
    ¦   ¦   +-- results/page.tsx
    ¦   ¦   +-- settings/page.tsx
    ¦   ¦   +-- students/page.tsx
    ¦   ¦   +-- students/[id]/page.tsx
    ¦   ¦   +-- students/[id]/student-detail-client.tsx
    ¦   ¦   +-- subjects/page.tsx
    ¦   ¦   +-- timetable/page.tsx
    ¦   ¦   +-- users/page.tsx
    ¦   +-- examination-dept/     # Examination Department module (isolated layout/sidebar)
    ¦   ¦   +-- layout.tsx
    ¦   ¦   +-- page.tsx
    ¦   ¦   +-- analytics/page.tsx
    ¦   ¦   +-- course-selection/page.tsx
    ¦   ¦   +-- exam-seat-allotment/page.tsx
    ¦   ¦   +-- marks-entering/page.tsx
    ¦   ¦   +-- reports/page.tsx
    ¦   ¦   +-- students/page.tsx
    ¦   ¦   +-- students/[department]/page.tsx
    ¦   ¦   +-- students/[department]/[year]/page.tsx
    ¦   +-- student-dashboard/
    +-- components/
    ¦   +-- app-sidebar.tsx
    ¦   +-- site-header.tsx
    ¦   +-- theme-provider.tsx
    ¦   +-- theme-toggle.tsx
    ¦   +-- erp/                  # ERP-specific components (guards, context, etc.)
    ¦   +-- examination-dept/     # Examination Dept UI (sidebar, data, tables, charts)
    ¦   +-- ui/                   # shadcn/ui components
    +-- hooks/
    ¦   +-- use-mobile.ts
    +-- lib/
    ¦   +-- erp/                  # Navigation/ERP utilities
    ¦   +-- mock-data/            # Local mock data used by UI
    ¦   +-- supabase/             # Supabase browser/server/middleware clients
    ¦   +-- utils.ts
    +-- public/                   # Static assets
+-- supabase/                     # Local Supabase CLI project (schema, RLS, seed, tests)
    +-- config.jsonc
    +-- migrations/
    +-- seed.sql
    +-- tests/
+-- docs/
    +-- database/                 # Architecture, README, security report
    +-- import/                   # CSV import specification
    +-- superpowers/              # Design and plan records
```

> `node_modules/`, `.next/`, and local env files are intentionally ignored and should not be committed.

## Prerequisites

- Node.js 20+ (recommended)
- npm
- Docker (for the local Supabase stack); the CLI runs through `npx supabase`

## Setup

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment variables**
   ```bash
   copy .env.example .env.local
   ```
   Fill in `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
   ```

3. **Start the local database**
   ```bash
   npx supabase start     # API :54321, DB :54322, Studio :54323, Mailpit :54324
   npx supabase db reset  # reapply migrations + deterministic seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

## Available Scripts (frontend)

```bash
npm run dev     # Start Next.js dev server
npm run build   # Production build
npm run start   # Start production server
npm run lint    # Run ESLint
```

## Notes

- The app currently includes mock data under `frontend/lib/mock-data/` for UI development; the local database is seeded with synthetic data on `db reset`.
- Database schema, RLS, seed and tests live in `supabase/`. See `docs/database/README.md`.
- Do not commit `node_modules/`, `.next/`, build output, or `.env*` files (except `.env.example`).
- Line endings are normalized via `.gitattributes` (`text=auto`) to avoid LF/CRLF churn across platforms.