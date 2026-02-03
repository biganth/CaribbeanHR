# Poultry Pro ERP — Architecture Overview

## Key Decisions (Based on Anthony's Direction)

### 1. Framework: **Next.js 16 (keep it)**
- Already have a working Next.js frontend — no need to rewrite
- Enterprise app needs SSR, `proxy.ts` auth guards (Next.js 16), server actions
- Server components work naturally with Drizzle for server-side data fetching
- Upgraded from Next.js 15 to 16 (PR #31) — uses `proxy.ts` instead of `middleware.ts`

### 2. Backend: **Supabase + Next.js Server Actions (no separate Go backend)**
- Supabase handles: PostgreSQL, Auth, Storage, Realtime, Edge Functions
- Next.js Server Actions replace the need for a separate API layer
- Drizzle ORM talks directly to Supabase PostgreSQL from server-side
- Go backend is a future option if/when you outgrow this — not needed now
- Keep it simple, ship faster

### 3. Architecture: **Server-Side Only — No Client-to-DB Access**
- **The browser never talks to the database.** No Supabase JS client making queries from the frontend.
- All data flows: Client → Next.js Server Actions (server-side) → Drizzle ORM → Supabase PostgreSQL
- Complex authorization (role hierarchy, salary visibility, department scoping) lives in **server-side TypeScript** — not on the client, not manipulable
- RLS enabled on all tables as a **simple tenant-isolation safety net** (e.g., "you can only see rows from your company") — one-liners, not complex logic
- RLS is the deadbolt; server-side TypeScript auth is the full security system
- **Why not RLS for everything?** Your HR permissions are too complex (role hierarchies, department scoping, salary bands, manager chains). Encoding that in SQL policies = impossible to debug, test, or maintain. In TypeScript = unit testable, debuggable, readable.
- **Why not client-side Supabase?** If the browser talks directly to the DB, you're trusting the client. We don't. The server is the only gatekeeper.
- Supabase Auth for authentication only (Google OAuth, domain-restricted)

### 4. Structure: **Monorepo with pnpm Workspaces**
```
poultry-pro/
├── apps/
│   └── web/                  # Next.js 16 app
├── packages/
│   ├── db/                   # Drizzle schema, migrations, queries
│   ├── auth/                 # Auth utilities, RBAC logic
│   ├── ui/                   # Shared UI components (Shadcn/ui)
│   └── types/                # Shared TypeScript types
├── supabase/                 # Supabase CLI config, seed data
├── pnpm-workspace.yaml
├── turbo.json                # Turborepo for build orchestration
└── package.json
```

### 5. App Structure: **Single App, Module Switcher**
- One app serves all users (employees, managers, HR, admin)
- Module switcher in sidebar: HR → (future) Feed Mill, Hatchery, etc.
- Role-based UI rendering — proxy.ts + component-level gates
- No separate subdomains or apps per module

### 6. Auth Flow: **Google OAuth Only**
- Google Workspace "Internal" app — domain-locked
- Supabase Auth handles the OAuth flow
- Database trigger validates domain as backup
- Profile auto-links to employee record on first login
- RBAC via profiles.role + permissions table

---

## Tech Stack Summary

| Layer | Choice | Why |
|-------|--------|-----|
| **Framework** | Next.js 16 + React 19 | SSR, server actions, proxy.ts, already built |
| **Styling** | Tailwind CSS + Shadcn/ui | Already in codebase, enterprise-ready components |
| **ORM** | Drizzle | SQL-transparent, lightweight, great Supabase compat |
| **Database** | Supabase PostgreSQL | Managed, includes auth/storage/realtime |
| **Auth** | Supabase Auth (Google OAuth) | Domain-restricted, JWT-based |
| **Authorization** | Server-side TypeScript + RLS floor | All auth checks on server via Server Actions, RLS as tenant-isolation backup |
| **Storage** | Supabase Storage | Documents, photos, signatures |
| **Monorepo** | pnpm workspaces + Turborepo | Clean separation, shared packages |
| **Testing** | Vitest + Playwright | Unit + E2E |
| **Deployment** | Vercel (web) + Supabase (backend) | Zero-config Next.js deploys |

---

## How Data Flows (Security Model)

```
Browser (untrusted)
  │
  │  User clicks "View Employee Salaries"
  │
  ▼
Next.js Server Action (server-side, not client)
  │
  │  1. Verify session (Supabase Auth JWT)
  │  2. Fetch user profile + role
  │  3. Check: does this role + department allow salary access?
  │  4. If NO → return 403, client never sees data
  │  5. If YES → query via Drizzle with scoped WHERE clauses
  │
  ▼
Drizzle ORM (server-side)
  │
  │  SELECT * FROM employees WHERE department_id = ? AND ...
  │
  ▼
Supabase PostgreSQL
  │
  │  RLS check: does this request belong to the right tenant?
  │  (Simple one-liner policy — tenant isolation only)
  │
  ▼
Data returns → Server Action filters/shapes → Client receives ONLY what they're allowed to see
```

**The client never sees raw database queries or unauthorized data. Period.**

---

## HR Module — Build Stages (High Level)

> Stages align with the detailed `implementation-plan.md` (Stages 0-8).

### Stage 0: Architecture & Setup ✅
- Monorepo setup (pnpm workspaces, Turborepo)
- Supabase project creation + Google OAuth config
- Drizzle schema setup in `packages/db`
- Next.js 16 with `proxy.ts` (replaces middleware.ts)

### Stage 1: Foundation ✅
- Auth flow: login → profile creation → role detection → routing
- **Server-side auth layer** in `packages/auth` — permission checks called from Server Actions
- Base layout: sidebar, module switcher, HR module in app shell
- RBAC: roles, permissions, `withAuth` wrapper
- RLS safety-net policies + audit triggers
- `hr_` table prefix convention adopted for HR tables

### Stage 2: Employee Database (Current)
- Core tables: `hr_employees`, `hr_departments`, `hr_job_titles`, `hr_employee_addresses` ✅
- Server Action wrapper with validation (issue #21)
- Employee/Department/Org CRUD Server Actions (issues #22-24)
- Employee list, detail, edit pages (issues #27-29)
- Org chart visualization, employment history, custom fields

### Stage 3: Time Off / Leave Management
- Leave policies (vacation, sick, Barbados statutory)
- Balance tracking + accrual calculations
- Request → Approval workflow
- Calendar view (who's out)
- Public holidays (Barbados)

### Stage 4: Onboarding
- Template builder (task checklists per role/dept)
- Onboarding session tracking
- Task assignment + progress
- Document collection during onboarding

### Stage 5: Self-Service Portal
- Employee profile view/edit (with approval for sensitive changes)
- Employee directory with privacy controls
- Notification center
- Company announcements + resources

### Stage 6: Document Management
- Supabase Storage integration
- Document categories, upload, versioning
- Access control (role + employee-level)
- E-signature requests

### Stage 7: Reports & Polish
- Audit trail viewer
- Reports + dashboards
- Performance optimization
- UI/UX polish, accessibility

### Stage 8: Testing & Deployment
- Unit + integration tests (Vitest)
- E2E tests (Playwright)
- Staging → Production deployment

---

## Key Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Scope creep across 5 modules | Ship Stage 0-1 first, validate with real users |
| Complex RBAC edge cases | Comprehensive test suite for auth layer |
| Barbados labor law compliance | Consult local HR expert for leave/statutory rules |
| Migration from mock data | Keep existing UI, swap data layer underneath |
| Solo developer bandwidth | AI-assisted development, modular architecture |

---

## What This Enables (Future)

- Other ERP modules (Feed Mill, Hatchery, etc.) plug into same monorepo
- Go microservices can be added later for compute-heavy operations
- Multi-tenant support (other Caribbean companies) via RLS tenant isolation
- Mobile app (React Native) sharing `packages/types` and `packages/auth`
- **Potential SaaS product** for Caribbean HR management
