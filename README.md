# YBIT ERP

Web-based ERP system for YBIT, built with Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, and Supabase.

## Features

- Role-based dashboard (Principal, Administrator, Faculty, Accountant)
- Student portal (`/student-dashboard`)
- Modules: Students, Faculty & Staff, Departments, Courses, Subjects, Academic Years, Timetable, Attendance, Examinations, Results, Fees & Payments, Announcements, Documents, Reports, User Management, Settings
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
├── .agents/                      # Local agent skills/workflows (tooling)
├── .kilo/                        # Kilo local config/agents (tooling)
├── .vscode/                      # Editor settings
├── frontend/                     # Next.js application
│   ├── app/                      # App Router routes
│   │   ├── layout.tsx            # Root layout (theme + toaster)
│   │   ├── page.tsx              # Redirects to role default route
│   │   ├── globals.css
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── dashboard/            # Admin/staff dashboard
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── data.json
│   │   │   ├── academic-years/page.tsx
│   │   │   ├── announcements/page.tsx
│   │   │   ├── attendance/page.tsx
│   │   │   ├── courses/page.tsx
│   │   │   ├── departments/page.tsx
│   │   │   ├── documents/page.tsx
│   │   │   ├── examinations/page.tsx
│   │   │   ├── faculty/page.tsx
│   │   │   ├── fees/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   ├── results/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   ├── students/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx
│   │   │   │       └── student-detail-client.tsx
│   │   │   ├── subjects/page.tsx
│   │   │   ├── timetable/page.tsx
│   │   │   └── users/page.tsx
│   │   └── student-dashboard/    # Student portal
│   │       ├── page.tsx
│   │       └── data.json
│   ├── components/
│   │   ├── app-sidebar.tsx
│   │   ├── chart-area-interactive.tsx
│   │   ├── data-table.tsx
│   │   ├── login-form.tsx
│   │   ├── nav-documents.tsx
│   │   ├── nav-main.tsx
│   │   ├── nav-secondary.tsx
│   │   ├── nav-user.tsx
│   │   ├── section-cards.tsx
│   │   ├── site-header.tsx
│   │   ├── theme-provider.tsx
│   │   ├── theme-toggle.tsx
│   │   ├── dashboard/            # Dashboard-specific components
│   │   ├── erp/                  # ERP-specific components (guards, context, etc.)
│   │   ├── student/              # Student portal components
│   │   └── ui/                   # shadcn/ui components
│   ├── data/
│   │   └── student.json          # Local student portal data
│   ├── hooks/
│   │   └── use-mobile.ts
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── erp/                  # Navigation/ERP utilities
│   │   ├── mock-data/            # Local mock data used by UI
│   │   ├── student-portal/       # Student portal store/types
│   │   └── supabase/             # Supabase browser/server/middleware clients
│   ├── public/                   # Static assets
│   ├── supabase/
│   │   └── migrations/
│   │       └── 20261205000000_init_erp.sql
│   ├── .env.example              # Required environment variables
│   ├── .gitignore
│   ├── AGENTS.md
│   ├── components.json           # shadcn/ui config
│   ├── eslint.config.mjs
│   ├── next.config.ts
│   ├── package.json
│   ├── proxy.ts
│   └── tsconfig.json
├── .gitattributes
├── .gitignore
├── kilo.json                     # Kilo workspace config
├── LICENSE
├── opencode.json                 # OpenCode config
├── package.json                  # Root workspace/dev dependency (shadcn)
├── package-lock.json
├── README.md
└── skills-lock.json
```

> Generated/local-only paths such as `node_modules/`, `frontend/node_modules/`, `frontend/.next/`, `frontend/tsconfig.tsbuildinfo`, and `.env*` files are ignored and should not be committed.

## Prerequisites

- Node.js 20+ (recommended)
- npm
- A Supabase project (for database/auth integration)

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
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Apply database migration (Supabase)**
   - Run the SQL in `frontend/supabase/migrations/20261205000000_init_erp.sql` in your Supabase SQL editor (or via Supabase CLI).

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

- The app currently includes mock data under `frontend/lib/mock-data/` and local JSON data for UI development.
- Do not commit `node_modules/`, `.next/`, build output, or `.env*` files (except `.env.example`).
- Line endings are normalized via `.gitattributes` (`text=auto`) to avoid LF/CRLF churn across platforms.
