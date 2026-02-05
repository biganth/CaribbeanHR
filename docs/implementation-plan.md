# Poultry Pro ERP — HR Module Implementation Plan

**Version:** 1.1
**Date:** February 3, 2026
**Scope:** HR Module (first vertical of the broader Poultry ERP system)
**Target Market:** Barbados / Caribbean companies

> **Revision Notes (v1.1):** Updated to reflect actual implementation state —
> Next.js 16 (not 15), `proxy.ts` (not `middleware.ts`), `packages/db` (not
> `packages/database`), flat app structure (no `src/`), `hr_` table prefix
> convention, removal of `packages/services` in favor of feature-based
> Server Actions, removal of `tooling/` directory. Stage numbering aligned
> with architecture-overview.md.

---

## Executive Summary

This plan covers the full implementation of the HR module for Poultry Pro ERP, from architecture setup through production deployment. The HR module encompasses 5 sub-modules: Employee Database, Time Off/Leave Management, Onboarding, Employee Self-Service Portal, and Document Management — totaling **44 database tables, 65 indexes, and 9 database functions**.

**Architecture Decision:** Drizzle ORM + server-side authorization (TypeScript) + Supabase as PostgreSQL host. RLS is used as a tenant-isolation safety net with basic policies, not as the primary authorization layer. Supabase Auth handles authentication (Google OAuth only, restricted to company domain).

**Estimated Total Duration:** 16–20 weeks (solo developer) / 10–13 weeks (2-person team)

---

## Table of Contents

- [Stage 0: Architecture & Setup](#stage-0-architecture--setup)
- [Stage 1: Foundation](#stage-1-foundation)
- [Stage 2: Employee Database](#stage-2-employee-database)
- [Stage 3: Time Off / Leave Management](#stage-3-time-off--leave-management)
- [Stage 4: Onboarding](#stage-4-onboarding)
- [Stage 5: Self-Service Portal](#stage-5-self-service-portal)
- [Stage 6: Document Management](#stage-6-document-management)
- [Stage 7: Reports & Polish](#stage-7-reports--polish)
- [Stage 8: Testing & Deployment](#stage-8-testing--deployment)
- [Appendix: Database Table Inventory](#appendix-database-table-inventory)

---

## Stage 0: Architecture & Setup

**Duration:** 1–1.5 weeks
**Dependencies:** None (greenfield)

### Objectives

- Establish monorepo structure and tooling
- Make and lock in the framework decision (Next.js vs Vite + React)
- Configure Supabase project (local + cloud)
- Set up Drizzle ORM with migration pipeline
- Establish CI/CD baseline

### Framework: Next.js 16

**Implemented: Next.js 16.1.6 / React 19.** Upgraded from 15 via PR #31.

Next.js 16 replaces `middleware.ts` with `proxy.ts` for request interception. The Drizzle ORM + server-side auth architecture maps onto Next.js Server Actions and Route Handlers. Business logic lives in shared packages, so switching frameworks remains possible if needed.

### Monorepo Structure (Actual)

```
poultry-pro/
├── apps/
│   └── web/                          # Next.js 16 app (no src/ directory)
│       ├── app/                      # App Router pages & layouts
│       │   ├── auth/callback/        # OAuth callback route
│       │   ├── dashboard/            # Dashboard page
│       │   └── login/                # Login page
│       ├── components/               # App-specific components
│       ├── hooks/                    # App-specific hooks
│       ├── lib/                      # App-specific utilities
│       ├── proxy.ts                  # Auth + route protection (Next.js 16)
│       ├── next.config.ts
│       ├── tailwind.config.ts
│       └── tsconfig.json
├── packages/
│   ├── db/                           # Drizzle schema + migrations
│   │   ├── src/
│   │   │   ├── schema/              # Drizzle table definitions
│   │   │   │   ├── employees.ts     # hr_employees table
│   │   │   │   ├── departments.ts   # hr_departments table
│   │   │   │   ├── job-titles.ts    # hr_job_titles table
│   │   │   │   ├── employee-addresses.ts  # hr_employee_addresses table
│   │   │   │   ├── auth.ts          # profiles, permissions, roles, etc.
│   │   │   │   └── index.ts
│   │   │   ├── client.ts            # Drizzle client setup
│   │   │   └── index.ts
│   │   ├── drizzle/                  # Generated migrations
│   │   ├── drizzle.config.ts
│   │   └── package.json
│   ├── auth/                         # Auth utilities + RBAC logic
│   │   ├── src/
│   │   │   ├── supabase/            # Supabase client factories
│   │   │   │   ├── server.ts        # Server-side client (cookies)
│   │   │   │   ├── client.ts        # Browser client
│   │   │   │   └── admin.ts         # Service role client
│   │   │   ├── rbac.ts             # Role/permission checking functions
│   │   │   ├── action-wrapper.ts    # withAuth HOF for Server Actions
│   │   │   └── types.ts
│   │   └── package.json
│   ├── ui/                           # Shared UI components (stub — issue #25)
│   │   └── package.json
│   └── types/                        # Shared TypeScript types
│       └── package.json
├── supabase/                         # Supabase CLI config + migrations
│   ├── migrations/                   # SQL migrations (RLS, triggers)
│   ├── seed.sql                      # Seed data
│   └── config.toml
├── docs/                             # Project documentation
├── .env.example
├── pnpm-workspace.yaml
├── package.json
├── turbo.json                        # Turborepo config
└── vercel.json                       # Vercel deployment config
```

> **Note:** The original plan included `packages/services/` for business logic
> and `tooling/` for shared configs. These were intentionally omitted —
> business logic will be co-located with Server Actions in feature directories
> within `apps/web/` (e.g., `apps/web/features/employees/actions.ts`).
> Shared tooling configs are deferred until needed.

### Table Naming Convention

All HR-module tables use the `hr_` prefix for module namespacing:
- `hr_employees`, `hr_departments`, `hr_job_titles`, `hr_employee_addresses`

Core/shared tables remain unprefixed: `organizations`, `profiles`, `permissions`,
`role_permissions`, `user_roles`, `audit_log`.

This convention was adopted based on the schema architecture research
(`docs/schema-architecture-research.md`) to support the multi-module ERP
design (HR, Feed Mill, Hatchery, Breeder, etc.).

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 0.1 | Initialize monorepo with `pnpm init` + `pnpm-workspace.yaml` | 1h | Define workspace packages |
| 0.2 | Set up Turborepo (`turbo.json`) with build/dev/lint/test pipelines | 1h | Task dependencies, caching |
| 0.3 | Create `apps/web` — Next.js 16 with App Router | 2h | ~~`create-next-app`~~ **DONE** — upgraded to Next.js 16 via PR #31 |
| 0.4 | Create `packages/ui` — Tailwind CSS + shadcn/ui base | 3h | **DONE** — issue #25. Custom composite components (DataTable, cn()), no shadcn duplication. |
| 0.5 | Create `packages/db` — Drizzle ORM setup | 3h | ~~`packages/database`~~ renamed to `packages/db`. **DONE** via PR #35 |
| 0.6 | Create `packages/auth` — Supabase client factories | 2h | **DONE** via PR #48 |
| ~~0.7~~ | ~~Create `packages/services`~~ | — | **REMOVED** — business logic co-located with Server Actions |
| ~~0.8~~ | ~~Shared `tooling/` configs~~ | — | **DEFERRED** — each package has own tsconfig |
| 0.9 | Set up Supabase project (local) | 2h | `supabase init`, `supabase start`, configure `.env.local` |
| 0.10 | Set up Supabase project (cloud) — staging | 1h | Create project on supabase.com, note credentials |
| 0.11 | Configure Drizzle → Supabase migration pipeline | 2h | `drizzle-kit generate` → `supabase/migrations/` |
| 0.12 | Set up GitHub Actions CI (lint + type-check + build) | 2h | Turborepo caching in CI |
| 0.13 | Docker Compose for local development (optional) | 2h | Supabase local already provides Postgres; this is for parity |
| 0.14 | Create `.env.example` with all required variables | 0.5h | Document each variable |

**Total: ~22 hours (≈ 3 days)**

### Key Technical Decisions

1. **Drizzle connection**: Use `postgres` (postgres.js) driver with `prepare: false` when connecting through Supabase's connection pooler (Transaction mode). Direct connection for migrations.

2. **Migration pipeline**: Drizzle Kit generates SQL → files placed in `supabase/migrations/` → applied via `supabase db push` (local) or `supabase db remote commit` (cloud). This keeps Supabase CLI as the single migration runner.

3. **Turborepo vs Nx**: Use Turborepo — simpler, sufficient for this scale, great with pnpm workspaces.

4. **Package internal structure**: Each package uses `tsup` for building, exports via `package.json` `exports` field with explicit subpath exports.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Drizzle Kit + Supabase migration conflicts | High | Always generate migrations via Drizzle Kit, never edit Supabase migrations directly. Test pipeline early. |
| Monorepo complexity slows development | Medium | Start simple — only add packages when shared. Keep `services` thin initially. |
| Next.js 15 App Router instability | Low | Stick to stable patterns (Server Components, Server Actions). Avoid experimental features. |

---

## Stage 1: Foundation

**Duration:** 1.5–2 weeks
**Dependencies:** Stage 0 complete

### Objectives

- Implement Google OAuth authentication flow
- Create profiles system with auto-linking to employees
- Build RBAC (Role-Based Access Control) with permission checking
- Establish base layout, navigation, and routing patterns
- Set up the authorization middleware layer

### Database Tables (Migration 001)

| Table | Purpose |
|-------|---------|
| `profiles` | Extends `auth.users` with role, employee link, avatar |
| `allowed_domains` | Whitelist of allowed email domains |
| `permissions` | Permission definitions (module × action) |
| `role_permissions` | Maps roles to permissions |
| `login_history` | Login audit trail |
| `system_settings` | Application settings (key-value) |
| `company_info` | Company profile and branding |
| `audit_log` | Generic audit trail for all entities |

### Database Functions & Triggers

| Function | Purpose |
|----------|---------|
| `validate_email_domain()` | BEFORE INSERT on `auth.users` — rejects unauthorized domains |
| `handle_new_user()` | AFTER INSERT on `auth.users` — creates profile, links to employee |
| `log_user_login()` | RPC — logs login events, updates profile |
| `audit_trigger_function()` | Generic audit trigger for sensitive tables |
| `update_updated_at_column()` | Auto-update `updated_at` on row modification |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 1.1 | Define Drizzle schema: `profiles`, `allowed_domains`, `permissions`, `role_permissions` | 3h | TypeScript schema matching spec |
| 1.2 | Define Drizzle schema: `login_history`, `audit_log`, `system_settings`, `company_info` | 2h | |
| 1.3 | Write raw SQL migration for triggers/functions (domain validation, handle_new_user, audit) | 3h | Drizzle custom migration for PL/pgSQL |
| 1.4 | Generate + apply first migration | 1h | Verify with `supabase db reset` |
| 1.5 | Seed data: default permissions, role_permissions, allowed_domains, company_info | 2h | `packages/database/src/seed.ts` |
| 1.6 | Configure Google OAuth in Supabase Dashboard | 1h | Internal app, redirect URIs |
| 1.7 | Implement Supabase client factories (server/client/admin) in `packages/auth` | 2h | Cookie-based session with `@supabase/ssr` |
| 1.8 | Build auth flow: login page → Google OAuth → callback → redirect | 3h | `app/(auth)/login/page.tsx`, `app/(auth)/callback/route.ts` |
| 1.9 | Implement `proxy.ts` for route protection (Next.js 16) | 3h | **DONE** via PR #52. Replaces middleware.ts. |
| 1.10 | Build RBAC utility functions in `packages/auth/src/rbac.ts` | 3h | `hasPermission()`, `hasRole()`, `canAccess()` — TypeScript, testable |
| 1.11 | Build `RoleGate` component for client-side conditional rendering | 1h | Wraps children with role check |
| 1.12 | Build authorization middleware for Server Actions | 3h | `withAuth()` / `withPermission()` HOFs for server actions |
| 1.13 | Build base layout: sidebar navigation, header, user menu | 4h | Responsive, role-aware nav items |
| 1.14 | Build admin layout (`(admin)`) and portal layout (`(portal)`) | 2h | Separate nav structures |
| 1.15 | Implement profile fetching hook (`useProfile`) and server-side `getProfile()` | 2h | Cache with React `cache()` on server |
| 1.16 | Build login/logout, session refresh, auth state management | 2h | Handle token refresh, expired sessions |
| 1.17 | Write RLS safety-net policies for profiles table | 1h | Basic: users can read own profile, admins can read all |
| 1.18 | Test auth flow end-to-end with real Google OAuth | 2h | Local Supabase + ngrok or Supabase cloud |

**Total: ~38 hours (≈ 5 days)**

### Key Technical Decisions

1. **Authorization architecture (hybrid approach)**:
   - **Primary**: TypeScript middleware/service layer checks permissions before any DB query. All Server Actions wrap with `withAuth(action, { requiredPermission: 'employees.read' })`.
   - **Secondary**: Basic RLS policies on sensitive tables as a safety net. These use `(SELECT auth.uid())` optimization pattern from the Supabase book.
   - **Why both**: Defense-in-depth. If a developer forgets the TypeScript check, RLS still blocks unauthorized access. But debugging and audit logging happen in TypeScript.

2. **Session management**: Use `@supabase/ssr` cookie-based sessions. The Supabase client on the server reads the session from cookies, verifies the JWT, and the profile/role is fetched server-side. No client-side token management.

3. **Permission granularity**: Module × Action matrix (e.g., `employees.read`, `time_off.approve`). Roles map to sets of permissions. The `hasPermission()` function checks the user's role against `role_permissions` — cached per request.

4. **Custom claims consideration**: Per the Supabase book, storing permissions in `app_metadata` on the JWT avoids DB lookups for RLS. We'll implement this in a later optimization pass if RLS policies need to be more complex. For now, the TypeScript auth layer handles it.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Google OAuth "Internal" app misconfigured | High (anyone could log in) | Domain validation trigger on `auth.users` as backup; test with external account |
| Session cookie issues in development | Medium | Use Supabase local for development; test cookie flow with `supabase start` |
| Role/permission schema too rigid | Medium | Design permissions as module×action pairs, extensible via DB inserts (no code changes) |

---

## Stage 2: Employee Database

**Duration:** 2–2.5 weeks
**Dependencies:** Stage 1 complete (auth, profiles, RBAC, layouts)

### Objectives

- Build the core employee CRUD (Create, Read, Update) operations
- Implement organizational structures (departments, divisions, locations)
- Build employee listing with search, filter, sort, pagination
- Implement employment history tracking
- Build org chart visualization
- Add custom fields support

### Database Tables (Migration 002)

| Table | Purpose |
|-------|---------|
| `divisions` | Top-level organizational grouping |
| `departments` | Departments (hierarchical via `parent_department_id`) |
| `locations` | Office/site locations (default: Barbados, `America/Barbados` TZ) |
| `employees` | Core employee record — 40+ fields including Barbados-specific (NIS, tax ID, parish) |
| `employment_history` | Tracks promotions, transfers, salary changes, terminations |
| `custom_field_definitions` | User-defined field definitions |
| `custom_field_values` | Custom field values for entities |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 2.1 | Define Drizzle schema: `divisions`, `departments`, `locations` | 2h | **DONE** — Issue #73. `hr_divisions` + `hr_locations` tables with org_id multi-tenancy, Barbados defaults. Employee `location` varchar replaced with `locationId`/`divisionId` FKs. `hr_departments` already existed. |
| 2.2 | Define Drizzle schema: `employees` (full 40+ field spec) | 3h | All Barbados-specific fields, proper constraints |
| 2.3 | Define Drizzle schema: `employment_history`, `custom_field_definitions`, `custom_field_values` | 2h | **DONE** — Issue #74. `hr_employment_history` with change_type enum, UUID FKs to job_titles/departments/locations, org_id multi-tenancy. `hr_custom_field_definitions` + `hr_custom_field_values` with org_id, typed value columns, polymorphic entity references. |
| 2.4 | Generate + apply migration 002 | 1h | Verify FK ordering |
| 2.5 | Seed data: sample divisions, departments, locations | 1h | **DONE** — Issue #75. Chickmont Foods Ltd org, 5 divisions (Operations, Sales, QA, Corporate, Feed Mill), 5 locations across parishes, 20 departments (15 top-level + 5 sub), 21 job titles with BBD salary ranges. |
| 2.6 | Seed data: 20–30 sample employees with varied statuses | 2h | **DONE** — Issue #76. 25 employees (CKM-0001–0025) with management hierarchy (GM → managers → supervisors → workers), 25 home addresses across 8 parishes, 29 employment history records (hires + terminations + leave). Statuses: 21 active, 2 on_leave, 2 terminated. Includes 2 foreign workers with work permits. |
| 2.7 | Build Server Actions: employee CRUD | 4h | **DONE** — Issue #22. Feature-based: `apps/web/features/employees/actions/`. 5 actions (create, get, update, delete, list) + Zod schemas. `withAuth` extended with `orgId`. |
| 2.8 | Build Server Actions: department CRUD | 2h | **DONE** — Issue #23. 6 actions (create, get, update, delete, list, getDepartmentTree) with hierarchy support (recursive CTE), soft delete with child/employee checks. 24 tests. |
| 2.9 | Build Server Actions: org settings | 2h | **DONE** — Issue #24. 4 actions (getOrganization, updateOrganization, getSettings, updateSettings) in `apps/web/features/organization/actions/`. Split data model: discrete columns for profile, JSONB for settings. Caribbean defaults. 22 tests. |
| 2.10 | Employee list page — server component with search/filter/sort | 5h | **DONE** — Issue #27. Server component at `(admin)/employees/page.tsx` with `(admin)` layout + sidebar. Server-side pagination via URL search params, department/status/type filters, debounced search. `listEmployees` action extended with department/job title joins. |
| 2.11 | Employee detail page — tabbed view (personal, job, compensation, history) | 5h | **DONE** — Issue #28. Server component at `(admin)/employees/[id]/page.tsx`. `getEmployee` extended with LEFT JOINs for department/division/location/job title/manager names. Tabbed read-only view (Personal, Employment, Compensation, Barbados Info, Emergency). Compensation tab permission-gated via `canViewSalary`. |
| 2.12 | Employee create form — multi-step wizard | 5h | **DONE** — Issue #77. 5-step wizard (Personal → Job → Compensation → Emergency → Review). React state navigation, per-step validation, shared form field helpers extracted from edit form. Route at `/employees/new`. |
| 2.13 | Employee edit — inline editing or edit mode on detail page | 4h | **DONE** — Issue #28. Edit button toggles to react-hook-form + Zod form. Submits via `updateEmployee` action. Reference data dropdowns for departments/divisions/locations/job titles/managers. Field-level error display. |
| 2.14 | Department management page (CRUD + hierarchy tree) | 4h | **DONE** — Issue #29. List view with data table (name, code, parent, head, employee count, status) + collapsible tree view. Create/edit via dialog, delete with employee count warning. Toggle between list/tree views. Enhanced `listDepartments` and `getDepartmentTree` actions with JOINs for head name, parent name, employee counts. |
| 2.15 | Division management page (CRUD) | 2h | **DONE** — Issue #78. List view with data table (name, code, head, employee count, status), search, pagination. Create/edit via dialog, delete with employee count warning. Server actions for CRUD with permission checks. Nav item added with Layers icon. |
| 2.16 | Location management page (CRUD) | 2h | **DONE** — Issue #79. List view with data table (name, city, parish, phone, employee count, status), HQ badge, search, pagination. Create/edit via dialog with all address fields + Barbados parish dropdown. Delete with employee count warning. Server actions for CRUD with permission checks. Nav item added with MapPin icon. |
| 2.17 | Org chart visualization | 5h | **DONE** — Issue #80. Custom CSS/Tailwind tree visualization (no external library). Recursive CTE server action, employee cards with level-based coloring, expand/collapse, search with highlight, department/division filters, zoom controls, minimap, drag-to-reorganize with confirmation dialog + circular reference detection + employment history tracking, print support. Nav item added with Network icon. |
| 2.18 | Employment history — auto-create history record on employee changes | 3h | **DONE** — Issue #81. Service-layer approach (ADR-007): `updateEmployee` detects changes to 7 tracked fields, auto-inserts `hr_employment_history` record in same transaction with change type detection (termination, transfer, salary_change, etc.). `createEmployee` inserts initial "hire" record. Optional user-provided `reason` field. New `getEmploymentHistory` action with LEFT JOINs for display names. Timeline UI tab on employee detail page. 24 unit tests for change detection logic. |
| 2.19 | Custom fields admin — define custom fields | 3h | **DONE** — Issue #82. Admin page at `/settings/custom-fields` with data table, dialog-based create/edit, delete confirmation. 6 server actions (CRUD + get/save values). Zod schemas with field key validation, select option requirements. Sidebar nav link under Settings. |
| 2.20 | Custom fields — render dynamic fields on employee forms | 3h | **DONE** — Issue #82. 8 field types (text, number, date, boolean, select, url, email, phone). `CustomFieldRenderer` maps type → component, `CustomFieldDisplay` for read-only. New "Custom Fields" tab on employee detail, edit form, and create wizard (step 5). Values saved per-entity with type-specific columns. |
| 2.21 | Employee number auto-generation | 1h | **DONE** — Issue #83. Configurable prefix + counter in org settings (`employee_number_prefix`, `employee_number_next_seq`, `employee_number_padding`). Auto-generates on employee creation (e.g., `CKM-0026`), atomically increments sequence in transaction. UI pre-fills with suggested number, editable for manual override. Pure utility with 5 unit tests. |
| 2.22 | Audit trail — attach `audit_trigger_function` to employees table | 1h | |
| 2.23 | Write RLS safety-net policies for employees, departments, etc. | 2h | Basic: own record + HR access |

**Total: ~59 hours (≈ 8 days)**

### Key Technical Decisions

1. **Employee creation flow**: Multi-step wizard using React state (not URL-based steps). Each step validates independently. Final submit sends all data in a single Server Action. Employment history "hire" record created automatically.

2. **Salary visibility**: Controlled at the service layer. `getEmployee()` accepts a `viewer` context and strips salary fields for unauthorized viewers. The `employees` table RLS policy does NOT handle column-level filtering — that's TypeScript's job. Consider a `salary_visible` permission separate from `employees.read`.

3. **Org chart data**: A recursive CTE query fetches the full reporting tree. For rendering, use `react-d3-tree` or `@xyflow/react` (React Flow). Pre-compute the tree server-side and pass as JSON to the client component.

4. **Employment history**: Created via service layer (not DB trigger) so we can capture the `created_by` user and `reason`. When `updateEmployee()` detects changes to job_title, department_id, salary_amount, or employment_status, it inserts into `employment_history` in the same transaction.

5. **Search/filter performance**: Use Drizzle's query builder with conditional `where` clauses. For full-text search on employee names, add a `tsvector` column later if needed. Simple `ILIKE` is fine for <10,000 employees.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Employee form complexity (40+ fields) | Medium | Multi-step wizard, field grouping, only required fields mandatory |
| Org chart performance with deep hierarchies | Low | Limit tree depth to 10 levels; lazy-load branches |
| Custom fields add significant complexity | Medium | Ship basic custom fields first (text, number, date, select). Skip multi_select initially. |

---

## Stage 3: Time Off / Leave Management ✅ COMPLETE

**Duration:** 2–2.5 weeks | **Status:** Completed
**Dependencies:** Stage 2 complete (employees, departments exist)

### Objectives

- Configure leave policies with Barbados labor law defaults
- Implement balance tracking with accrual calculations
- Build request/approval workflow
- Create team calendar view (who's out)
- Handle public holidays (Barbados)

### Database Tables (Migration 003)

| Table | Purpose |
|-------|---------|
| `time_off_policies` | Policy definitions (vacation, sick, etc.) with accrual rules |
| `time_off_balances` | Per-employee, per-policy, per-year balances (computed `current_balance`) |
| `time_off_balance_adjustments` | History of balance changes |
| `time_off_requests` | Leave requests with status workflow |
| `time_off_approval_history` | Audit trail of approval actions |
| `public_holidays` | Barbados public holidays by year |
| `time_off_calendar` | Denormalized calendar entries for "who's out" views |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 3.1 | Define Drizzle schema: all 7 time-off tables | 4h | Include computed `current_balance` column |
| 3.2 | Generate + apply migration 003 | 1h | |
| 3.3 | Seed: Barbados default policies (vacation 15d, sick 12d, personal 3d, maternity 12w, paternity 1w) | 2h | Based on Barbados Employment Rights Act |
| 3.4 | Seed: Barbados public holidays for current + next year | 1h | Errol Barrow Day, Emancipation Day, Kadooment Day, Independence Day, etc. |
| 3.5 | Build service: `time-off-policies.ts` — CRUD + policy assignment | 3h | |
| 3.6 | Build service: `time-off-balances.ts` — balance queries, adjustments, accrual calculation | 5h | Port the `calculate_time_off_accrual` logic to TypeScript for primary use; keep PG function for batch jobs |
| 3.7 | Build service: `time-off-requests.ts` — create, approve, deny, cancel, withdraw | 5h | Full status workflow with balance validation |
| 3.8 | Time off policies admin page — configure policies | 4h | Form with accrual settings, limits, Barbados-specific statutory flags |
| 3.9 | Employee time off summary — balances overview | 3h | Per-policy balance cards with used/remaining/pending |
| 3.10 | Time off request form — date picker, policy selector, half-day support | 4h | Validate against balance, show conflicts |
| 3.11 | Request approval inbox — manager/HR view | 4h | List pending requests, team context, approve/deny with notes |
| 3.12 | Request status tracking — employee view of their requests | 2h | Timeline of request status changes |
| 3.13 | Team calendar — "who's out" view | 5h | Monthly calendar grid, filter by department, show approved leave + holidays |
| 3.14 | Public holidays management page | 2h | CRUD + observed date handling |
| 3.15 | Balance adjustments — manual corrections by HR | 2h | With reason logging |
| 3.16 | Approval notification — create notifications on request submit | 2h | Uses notifications table from Stage 5, or simple email via Supabase Edge Function |
| 3.17 | Year-end carryover logic | 3h | Service function to calculate carryover, create new year balances |
| 3.18 | Accrual batch job — monthly or per-pay-period accrual processing | 3h | Can be pg_cron or Edge Function triggered on schedule |
| 3.19 | RLS safety-net policies for time_off tables | 1h | |

**Total: ~56 hours (≈ 8 days)**

### Key Technical Decisions

1. **Accrual calculation**: Implemented in TypeScript service layer (not solely in PG function). This makes it testable and debuggable. The PG function from the spec is kept for potential batch processing via `pg_cron`, but the service layer is the primary interface.

2. **Balance as computed column**: The `current_balance` is a `GENERATED ALWAYS AS` stored column in PostgreSQL — automatically computed from opening_balance + accrued + adjustment + carryover - used - pending - expired. This ensures consistency. Drizzle maps this as a read-only column.

3. **Request workflow states**: `draft` → `pending` → `approved`/`denied`/`cancelled`/`withdrawn`. Only the employee can withdraw a pending request. Only the approver (manager or HR) can approve/deny. Only HR can cancel an approved request.

4. **Half-day support**: The spec supports `start_half` and `end_half` (full, first_half, second_half). The `total_days` calculation accounts for this. Service layer validates that half-day + half-day on the same day doesn't exceed 1.0.

5. **Calendar denormalization**: `time_off_calendar` stores one row per employee per date (expanded from request date ranges). This is populated by the service layer when a request is approved and cleaned up on cancellation. Enables fast calendar queries.

### Barbados-Specific Considerations

- **Vacation**: Statutory minimum of 3 weeks (15 working days) after 1 year of continuous employment
- **Sick leave**: Typically 12 days per year (company-specific, not statutory)
- **Maternity**: 12 weeks (Maternity Leave Act)
- **Paternity**: Not statutory but commonly offered (1–2 weeks)
- **Public holidays**: 11 gazetted holidays; if holiday falls on Sunday, observed on Monday

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Accrual logic edge cases (mid-year hires, waiting periods, caps) | High | Comprehensive unit tests for accrual calculator; use property-based testing |
| Calendar denormalization drift | Medium | Rebuild calendar entries nightly or on-demand; add consistency check |
| Barbados labor law changes | Low | Policies are configurable, not hard-coded; statutory fields are informational |

---

## Stage 4: Onboarding

**Status: COMPLETE**
**Duration:** 1.5–2 weeks
**Dependencies:** Stage 2 (employees), partially Stage 6 (documents — can stub document references)

### Objectives

- Build onboarding template system (reusable blueprints per department/role)
- Implement task assignment and tracking workflow
- Build progress dashboard for HR and managers
- Enable document collection during onboarding
- Set up automated notifications for task assignments and reminders

### Database Tables (Migration 004)

| Table | Purpose |
|-------|---------|
| `onboarding_templates` | Blueprint definitions (per department, employment type) |
| `onboarding_task_templates` | Tasks within a template (with phases, categories, assignment rules) |
| `onboarding_sessions` | Active onboarding instance for a specific employee |
| `onboarding_tasks` | Task instances (copied from templates, customizable) |
| `onboarding_task_documents` | Documents collected during onboarding tasks |
| `onboarding_checklist_items` | Quick checklist items (lightweight) |
| `onboarding_notifications` | Onboarding-specific notifications |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 4.1 | Define Drizzle schema: all 7 onboarding tables | 3h | Include computed `progress_percentage` |
| 4.2 | Generate + apply migration 004 | 1h | Depends on employees, departments |
| 4.3 | Write trigger/service logic: initialize tasks from template on session create | 3h | Port `initialize_onboarding_tasks()` — either as PG trigger or service layer |
| 4.4 | Write trigger/service logic: update session progress on task completion | 2h | Update `completed_tasks` count |
| 4.5 | Build service: `onboarding-templates.ts` — template CRUD | 3h | |
| 4.6 | Build service: `onboarding-sessions.ts` — session lifecycle, task management | 4h | Create session, complete task, skip task, reassign |
| 4.7 | Template builder page — create/edit templates with tasks | 5h | Drag-and-drop task ordering, phase grouping, assignment rules |
| 4.8 | Onboarding dashboard (HR view) — all active sessions with progress | 4h | Progress bars, overdue tasks, filterable |
| 4.9 | Onboarding detail page — session view with all tasks | 4h | Task list by phase, status toggles, document upload slots |
| 4.10 | "Start onboarding" action from employee detail page | 2h | Select template, set start date, assign buddy/HR contact |
| 4.11 | Task assignment notification system | 2h | On session creation, notify all assigned users |
| 4.12 | My onboarding tasks (assignee view) — tasks assigned to me | 3h | For managers, IT, buddies who have onboarding tasks |
| 4.13 | New hire onboarding view — employee sees their own onboarding progress | 3h | Checklist UI, document upload, mark tasks complete |
| 4.14 | Seed: sample onboarding templates (general, IT department, management) | 2h | |
| 4.15 | RLS safety-net policies | 1h | |

**Total: ~42 hours (≈ 6 days)**

### Key Technical Decisions

1. **Task initialization**: Use a **service-layer approach** (not PG trigger) for creating tasks from templates. Reason: we need to resolve dynamic assignments (manager, buddy) and the trigger approach from the spec complicates debugging. The service function runs in a transaction: create session → create tasks → update counts → send notifications.

2. **Progress tracking**: `progress_percentage` is a `GENERATED ALWAYS AS` stored column based on `completed_tasks / total_tasks`. Updated via trigger when `onboarding_tasks` changes.

3. **Phase-based display**: Tasks are grouped by phase (`pre_boarding`, `day_one`, `first_week`, `first_month`, `ongoing`). The UI renders collapsible sections per phase.

4. **Document collection**: Tasks marked `requires_document_upload = true` show an upload zone. Uploaded files go to Supabase Storage (`documents` bucket) and link via `onboarding_task_documents`. Full document management (Stage 6) is not required — a simple upload with filename/type is sufficient for now.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Template builder UX complexity | Medium | Start with a simple list-based builder; add drag-and-drop in polish phase |
| Task dependency chains create blocked tasks | Medium | Only support linear dependencies initially; skip DAG complexity |
| Notification fatigue | Low | Batch notifications; respect notification preferences (Stage 5) |

---

## Stage 5: Self-Service Portal ✅ COMPLETE

**Duration:** 1.5–2 weeks | **Status:** Completed
**Dependencies:** Stages 1-3 (auth, employees, time-off). Stage 4 partial (onboarding view)

### Objectives

- Build the employee-facing portal as a distinct UI experience
- Profile viewing and edit requests
- Notification center with preferences
- Employee directory with privacy controls
- Company announcements system
- Company resources / quick links

### Database Tables (Migration 005)

| Table | Purpose |
|-------|---------|
| `self_service_actions` | Audit trail of employee self-service activities |
| `profile_change_requests` | Pending changes needing HR approval |
| `notifications` | In-app notification system |
| `notification_preferences` | Per-user delivery preferences |
| `announcements` | Company-wide or targeted announcements |
| `announcement_acknowledgments` | Tracking who acknowledged |
| `directory_privacy` | Employee privacy settings for directory |
| `company_resources` | Quick links, forms, policies |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 5.1 | Define Drizzle schema: all 8 self-service tables | 3h | **DONE** — Issue #90. 6 new schema files + expanded notifications.ts. Tables: `hr_self_service_actions`, `hr_profile_change_requests`, `hr_notification_preferences`, `hr_announcements`, `hr_announcement_acknowledgments`, `hr_directory_privacy`, `hr_company_resources`. Expanded `hr_notifications` with priority, archive, delivery tracking, 9 new notification types. |
| 5.2 | Generate + apply migration 005 | 1h | **DONE** — Issue #90. Migration `0003_tranquil_lady_deathstrike.sql`: 9 enums, 7 tables, ALTER notifications. |
| 5.3 | Build service: `notifications.ts` — create, mark read, preferences | 3h | **DONE** — Issue #91. `features/notifications/actions/notifications.ts`: 7 actions (list with pagination/filtering, create with preference checking, mark read, mark all read, archive, archive all read, delete). `features/notifications/actions/preferences.ts`: 3 actions (get, update single, batch upsert). Moved from `features/onboarding/` to dedicated `features/notifications/` directory. |
| 5.4 | Build service: `profile-changes.ts` — request, approve, deny | 2h | **DONE** — Issue #92. `features/self-service/actions/change-requests.ts`: 6 actions (submit, list mine, list pending/HR, approve, deny, cancel). Submit prevents duplicate pending requests, notifies HR. Approve applies change in transaction + notifies employee. Deny requires reason + notifies. `features/self-service/actions/update-own-profile.ts`: direct save for self-editable fields with audit logging. `features/self-service/actions/get-my-profile.ts`: fetches own record with joins, logs profile_view. |
| 5.5 | Build service: `directory.ts` — search with privacy filtering | 2h | **DONE** — Issue #93. `features/self-service/actions/directory.ts`: `searchDirectory` action with LEFT JOINs on departments, locations, job titles, manager, directory_privacy. Privacy filtering in TypeScript (mobile, personal email/phone, birthday as "Mon DD", work anniversary). `features/self-service/actions/privacy-settings.ts`: get + upsert privacy settings. No specific permission required (any authenticated user). |
| 5.6 | Build service: `announcements.ts` — CRUD, targeting, acknowledgment | 2h | **DONE** — Issue #94. `features/announcements/actions/announcements.ts`: 10 actions (list admin, list portal with targeting logic, get, create, update, publish, archive, delete, acknowledge with upsert, acknowledgment stats with targeted count). Targeting filters by audience type (all/department/location/specific) using PostgreSQL array containment. |
| 5.7 | Portal dashboard page — welcome, balances summary, upcoming events, announcements | 4h | **DONE** — Issue #96. Server Component at `/portal` calling 5 actions in parallel. `PortalDashboard` client component with welcome message, time-off balance cards (color-coded progress bars), upcoming approved leave, `LatestAnnouncementsWidget` reuse, birthday/anniversary widgets (privacy-filtered), quick actions (Request Time Off, View Directory, View Resources). New self-service actions: `getMyBalances` (own balances, no permission gate), `getMyUpcomingTimeOff` (next approved leaves), `getUpcomingCelebrations` (birthdays/anniversaries this month respecting `directory_privacy`). |
| 5.8 | My profile page — view own employee record | 3h | **DONE** — Issue #92. `MyProfile` component at `/portal/profile` with tabbed view (Personal, Employment, Compensation, Emergency Contact, Change Requests). Inline pending-change indicators next to fields with pending requests. |
| 5.9 | Edit profile — fields employee can edit + change request flow for restricted fields | 3h | **DONE** — Issue #92. `ProfileEditForm` with two sections: self-editable fields (phone, email, emergency contact) via direct save with react-hook-form/Zod; request-required fields (name, marital status) via dialog with value + reason. HR-only fields shown as locked. `ChangeRequestList` table with cancel action. HR inbox at `/change-requests` with approve/deny workflow + notes. AuthContext extended with employeeId + role. |
| 5.10 | Notification center — bell icon + dropdown + full notification page | 4h | **DONE** — Issue #91. Generic `NotificationBell` component (replaces onboarding-scoped bell) with all 20 type labels, priority coloring, "View all" link. `NotificationCenter` full-page component with type/read/archived filters, pagination, mark read/archive/delete actions. Pages at `/notifications` (admin) and `/portal/notifications` (portal). Portal layout created at `app/(authenticated)/portal/` with sidebar nav. |
| 5.11 | Notification preferences page | 2h | **DONE** — Issue #91. `NotificationPreferences` component with category-grouped table (Time Off, Onboarding, Self-Service, People, General), per-type toggles for in-app/email/push, frequency selection (immediate/daily/weekly/never). Batch save. Pages at `/settings/notifications` (admin) and `/portal/settings/notifications` (portal). Push toggle disabled with note about future availability. |
| 5.12 | Employee directory — searchable, filterable list with cards | 4h | **DONE** — Issue #93. `EmployeeDirectory` client component at `/portal/directory` with card grid layout (responsive 1-4 columns), search by name/email/job title, department + location filter dropdowns, expandable cards (click to show location, manager, mobile, personal contact, birthday, anniversary — all privacy-controlled). Privacy settings page at `/portal/settings/privacy` with toggle switches. Portal sidebar updated with Settings group (Notifications + Privacy). |
| 5.13 | Announcements feed — list with pinned, acknowledgment buttons | 3h | **DONE** — Issue #94. `AnnouncementsFeed` component at `/portal/announcements` with pinned items at top, priority badges (color-coded), acknowledge button for required announcements, read/unread filter, pagination. `LatestAnnouncementsWidget` dashboard component exported for #96. |
| 5.14 | Announcements admin — create, target, publish, track acknowledgments | 3h | **DONE** — Issue #94. `AnnouncementsAdmin` table at `/announcements` with search, status filter, publish/archive/delete with confirmation dialogs. `AnnouncementForm` at `/announcements/new` and `/announcements/[id]/edit` with markdown textarea + preview, badge-based multi-select targeting (departments/locations/employees), priority/scheduling/acknowledgment settings. `AcknowledgmentStats` at `/announcements/[id]/stats` with summary cards, progress bar, detailed acknowledgment list. Admin sidebar updated with Megaphone icon. |
| 5.15 | Company resources page — categorized links and documents | 2h | **DONE** — Issue #95. `ResourcesGrid` component at `/portal/resources` with category filter, responsive grid (2-3 columns), featured resources with star badge, category-colored icons, external link buttons. 7 categories (policy, benefit, form, training, tool, contact, other) with color coding. Visibility filtering respects department/role settings. |
| 5.16 | Resources admin — CRUD for company resources | 2h | **DONE** — Issue #95. `ResourcesAdmin` table at `/resources` with search, category/status filters, pagination (50/page). Create/edit forms at `/resources/new` and `/resources/[id]/edit` with two-column layout: details (title, description, URL, category, icon) + display/visibility settings (order, featured, active, department/role targeting). Delete with confirmation dialog. Admin sidebar updated with BookOpen icon. |
| 5.17 | Birthday/anniversary widgets on dashboard | 2h | **DONE** — Issue #96. `getUpcomingCelebrations` action queries employees by `EXTRACT(MONTH FROM date_of_birth)` and `EXTRACT(MONTH FROM hire_date)`, LEFT JOINs `directory_privacy` for show_birthday/show_work_anniversary filtering. Anniversary widget shows years of service. Both sorted by day of month. |
| 5.18 | Seed: sample announcements, resources | 1h | **DONE** — Issue #97. 5 announcements (welcome, leave policy, holidays, benefits enrollment, IT maintenance draft), 10 company resources (3 policies, 1 benefit, 2 forms, 2 tools, 1 training, 1 contact), directory privacy defaults for all 25 seed employees. |
| 5.19 | RLS safety-net policies for notifications, self-service tables | 1h | **DONE** — Issue #97. Migration `0005_rls_stage5_self_service.sql`: tenant isolation on all 8 Stage 5 tables. Notifications + notification_preferences enforce own-record access via `auth.uid()`. Immutable tables (self_service_actions, announcement_acknowledgments) have no UPDATE/DELETE policies. Fine-grained role checks (HR vs employee) handled in TypeScript layer per ADR-003. |

**Total: ~46 hours (≈ 6 days)**

### Key Technical Decisions

1. **Portal vs Admin**: The `(portal)` route group has a distinct layout — simpler navigation, employee-focused. The `(admin)` route group has the full HR navigation. Both share the same auth system but different UI shells. Navigation items are driven by role.

2. **Profile change requests**: Fields are categorized as:
   - **Self-editable**: personal phone, emergency contact, address, personal email
   - **Request-required**: name, bank details, marital status (need HR verification)
   - **HR-only**: salary, job title, department, employment status (employees can't request these)

3. **Notification delivery**: In-app notifications are primary. Email delivery can be added via Supabase Edge Functions triggered by database webhooks. Skip push notifications for v1.

4. **Directory privacy**: Defaults to showing work info (email, phone, title). Employees can toggle visibility of personal email, personal phone, mobile, birthday, anniversary via `directory_privacy` settings.

5. **Real-time notifications (optional enhancement)**: Use Supabase Realtime to subscribe to the `notifications` table for live updates. This is one place where the Supabase JS client is used alongside Drizzle — per the hybrid architecture recommendation.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Portal UX doesn't feel distinct from admin | Medium | Different layout, color scheme, simplified nav; user testing early |
| Notification volume overwhelming | Low | Smart defaults, digest options, announcement targeting |
| Privacy settings create complex queries | Low | Privacy is a LEFT JOIN with COALESCE defaults; not a performance concern |

---

## Stage 6: Document Management

**Duration:** 1.5–2 weeks
**Dependencies:** Stage 2 (employees, departments), Stage 1 (auth)

### Objectives

- Implement secure document storage using Supabase Storage
- Build document categorization and access control
- Create document templates with placeholder substitution
- Implement e-signature requests and tracking
- Build version control for documents
- Add expiration alerts

### Database Tables (Migration 006)

| Table | Purpose |
|-------|---------|
| `document_categories` | Hierarchical folders with visibility settings |
| `documents` | Core document records with metadata, versioning, status |
| `document_templates` | Templates with placeholders for document generation |
| `document_access` | Fine-grained access control per document |
| `document_access_log` | Audit: who viewed/downloaded what |
| `document_acknowledgments` | Employee acknowledgment of documents |
| `signature_requests` | E-signature workflow |
| `signature_request_recipients` | Individual signers with status |
| `document_expiration_alerts` | Alert configuration for expiring documents |

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 6.1 | Define Drizzle schema: all 9 document tables | 4h | **DONE** — Issue #87. 5 schema files: `document-categories.ts`, `documents.ts` (+ access, access_log, acknowledgments), `document-templates.ts`, `signature-requests.ts` (+ recipients), `document-expiration-alerts.ts`. 9 enums, 9 tables, 32 indexes, 22 FKs. All tables follow `hr_` prefix, orgId multi-tenancy, audit columns pattern. |
| 6.2 | Generate + apply migration 006 | 1h | **DONE** — Issue #87. Migration `0004_giant_starjammers.sql`. |
| 6.3 | Configure Supabase Storage buckets: `documents` (private), `profile-photos` (public), `signatures` (private) | 1h | **DONE** — Issue #98. Migration `0006_storage_buckets.sql`. 3 buckets with size limits and MIME type restrictions. |
| 6.4 | Build service: `documents.ts` — upload, download, list, version, archive | 5h | **DONE** — Issue #98. 10 server actions: upload (FormData), list with search/filter/pagination, get, update, archive, restore, delete, create new version (transactional), signed download URL, version history (recursive CTE). Admin client for Storage, Zod schemas in `features/documents/schemas/document.ts`. |
| 6.5 | Build service: `document-access.ts` — grant, revoke, check access | 3h | **DONE** — Issue #99. `checkAccess()` with 3-tier fallback: role bypass (super_admin/admin/hr_manager) → owner check → document-level grants (employee/department/role, hierarchical: manage>edit>download>view) → category visibility. Server actions: checkDocumentAccess, grantDocumentAccess, revokeDocumentAccess, listDocumentAccessGrants, getDocumentAccessLog. Integrated into all existing document actions (getDocument, listDocuments with SQL-level filtering, updateDocument, archive/restore/delete, createNewVersion, getDocumentDownloadUrl, getDocumentVersions, logDocumentView). |
| 6.6 | Build service: `signatures.ts` — request, sign, track | 3h | **DONE** — Issue #102. `features/documents/actions/signatures.ts`: 8 server actions (createSignatureRequest, sendSignatureRequest, signDocument, declineSignature, cancelSignatureRequest, listSignatureRequests, getSignatureRequest, listMyPendingSignatures). Sequential signing with sign_order enforcement, auto-completion, notification integration (3 new notification types via migration 0007). Zod schemas in `features/documents/schemas/signature.ts`. |
| 6.7 | Document library page (HR) — browse by category, search, filter | 4h | **DONE** — Issue #100. `(admin)/documents/page.tsx` with category tree sidebar, data table (TanStack), search/filter/sort (URL-driven), pagination. Components: `document-table.tsx`, `document-table-columns.tsx`, `document-filters.tsx`, `category-sidebar.tsx`. |
| 6.8 | Document upload form — metadata, category, access control | 3h | **DONE** — Issue #100. `(admin)/documents/upload/page.tsx` with drag-and-drop file upload, metadata fields (title, description, category, owner, tags, status, expiration), file type/size validation. Component: `document-upload-form.tsx`. |
| 6.9 | Document detail page — preview, metadata, version history, access log | 4h | **DONE** — Issue #100. `(admin)/documents/[id]/page.tsx` with iframe-based PDF/image preview, metadata sidebar, version history table, access log table, download/archive/restore/delete actions. Component: `document-detail.tsx`. |
| 6.10 | Document categories admin — CRUD for category hierarchy | 2h | **DONE** — Issue #100. `(admin)/settings/document-categories/page.tsx` with tree view, create/edit/delete dialogs, visibility settings, parent selection, sort order. Category CRUD actions: `document-categories.ts` (list tree, list flat, create, update, delete with safety checks). Component: `category-admin.tsx`. Added sidebar nav link. |
| 6.11 | Document templates admin — create templates with placeholders | 4h | **DONE** — Issue #101. Tiptap rich text editor with formatting toolbar. Template CRUD actions: `document-templates.ts` (list, get, create, update, delete). Zod schemas in `document-template.ts`. Placeholder management UI with common quick-add + custom placeholders. Pages: `/documents/templates` (list), `/templates/new` (create), `/templates/[id]/edit` (edit). Components: `tiptap-editor.tsx`, `template-form.tsx`, `template-table.tsx`. |
| 6.12 | Generate document from template — fill placeholders, produce PDF | 4h | **DONE** — Issue #101. `@react-pdf/renderer` for PDF generation. HTML-to-React-PDF converter in `lib/template-pdf.tsx` (handles headings, paragraphs, lists, bold/italic, hr). `generateFromTemplate` server action fills placeholders, renders PDF, uploads to Supabase Storage, creates document record. Generate UI at `/templates/[id]/generate` with placeholder value form, live preview, and PDF download. Component: `generate-document-form.tsx`. |
| 6.13 | E-signature flow — request signature, sign with typed/drawn signature | 5h | **DONE** — Issue #102. `SignatureCapture` component with dual modes: drawn (react-signature-canvas) and typed (Dancing Script font rendered to canvas). `SignatureRequestForm` for creating requests with document selection, recipient ordering, message, expiry. `SignatureRequestDetail` with progress bar, recipient status table, send/cancel actions. `SigningPage` with document preview (iframe), signature capture, decline flow, sequential signing enforcement. Pages at `/documents/signatures`, `/documents/signatures/new`, `/documents/signatures/[id]`, `/documents/signatures/[id]/sign`. Admin sidebar nav item with PenTool icon. |
| 6.14 | Employee document tab — documents associated with an employee | 2h | **DONE** — Issue #103. `EmployeeDocumentsTab` component on employee detail page, filtered by `ownerEmployeeId`. Upload dialog pre-fills owner. Table with title, type, size, status, expiry, download/view actions. |
| 6.15 | Document acknowledgment flow — employee acknowledges a document | 2h | **DONE** — Issue #103. `acknowledgeDocument`, `listMyPendingAcknowledgments`, `getAcknowledgmentStats`, `listDocumentAcknowledgments` actions. Portal page at `/portal/documents` with pending/acknowledged tabs, acknowledgment dialog with optional notes. Admin document detail shows acknowledgment progress bar. Uses document_access grants to determine required acknowledgments. 3 new notification types via migration 0008. |
| 6.16 | Expiration alerts — batch check for expiring documents, create notifications | 2h | **DONE** — Issue #103. `createExpirationAlert`, `listExpirationAlerts`, `dismissAlert`, `checkExpiringDocuments` actions. Batch scan finds due alerts, notifies document owners + HR managers, auto-expires documents, supports dry-run and recurring alerts. API route at `/api/cron/document-expiration` for scheduled triggers with CRON_SECRET auth. |
| 6.17 | Write Supabase Storage RLS policies (safety-net) | 2h | Based on spec's storage policies |
| 6.18 | Seed: sample categories, template examples | 1h | |

**Total: ~52 hours (≈ 7 days)**

### Key Technical Decisions

1. **Storage architecture**: Files go to Supabase Storage (S3-compatible). Metadata (name, type, size, path, access control) lives in PostgreSQL via Drizzle. The `storage_path` column links the two. Upload flow: Server Action receives file → uploads to Storage → inserts metadata record in a transaction.

2. **Access control**: Three-tier fallback:
   - **Document-level**: `document_access` table grants/denies per employee, department, or role
   - **Category-level**: `document_categories.visibility` (all_employees, managers, hr_only, admin_only)
   - **Default**: HR can access all documents; employees access only their own documents
   
   Checked in the TypeScript service layer, NOT in RLS (too complex for SQL policies).

3. **E-signatures**: Simple implementation — not legally binding e-signatures (that would require DocuSign/HelloSign integration). Sufficient for internal HR processes (acknowledgments, policy acceptance). Signature data stored as base64 PNG.

4. **PDF generation**: Use `@react-pdf/renderer` for template-based generation or `puppeteer`/`playwright` for HTML→PDF conversion. Start with HTML→PDF via a Supabase Edge Function to avoid adding puppeteer to the Next.js app.

5. **Version control**: New version = new `documents` row with `parent_document_id` pointing to previous version, `is_latest_version = true` on new, `false` on old. Not git-style — simple linear versioning.

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Supabase Storage file size limits | Medium | Supabase allows up to 5GB per file; set app-level limits (50MB for documents) |
| PDF generation complexity | Medium | Start with simple HTML→PDF; defer complex templates to later |
| E-signature legal validity | Low | Clearly label as "internal acknowledgment," not legal e-signature |

---

## Stage 7: Reports & Polish ✅

**Status:** Complete (February 4, 2026)
**Duration:** 1.5–2 weeks
**Dependencies:** Stages 2–6 complete

### Objectives

- Build core HR reports and dashboards
- Implement data export (CSV, PDF)
- Polish UI/UX across all modules
- Performance optimization
- Audit trail review interface
- Dashboard analytics

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| 7.1 | HR Dashboard — headcount summary, department breakdown, status distribution | 4h | Charts with recharts or chart.js |
| 7.2 | Headcount report — filterable by department, location, status, date range | 3h | |
| 7.3 | Time off report — usage by policy, department; trending | 3h | |
| 7.4 | Onboarding report — completion rates, average time, bottleneck tasks | 2h | |
| 7.5 | Birthday/anniversary report — upcoming celebrations | 1h | |
| 7.6 | Employee turnover report — terminations, rehires, retention | 3h | |
| 7.7 | Document compliance report — expiring docs, unsigned docs, missing docs | 2h | |
| 7.8 | CSV export for all list views (employees, time-off, etc.) | 3h | Generic export utility |
| 7.9 | PDF export for individual reports | 3h | Server-side PDF generation |
| 7.10 | Audit log viewer — filterable, searchable audit trail | 3h | For super_admin only |
| 7.11 | UI polish pass — consistent spacing, loading states, empty states, error boundaries | 5h | Across all modules |
| 7.12 | Mobile responsiveness pass | 4h | Especially portal views |
| 7.13 | Performance audit — identify and fix slow queries | 3h | Drizzle query analysis, add indexes |
| 7.14 | Pagination optimization — cursor-based for large lists | 2h | Replace offset pagination where needed |
| 7.15 | Image optimization — employee photos, avatars | 1h | Supabase Storage image transforms |
| 7.16 | Accessibility audit (WCAG 2.1 AA) | 3h | Keyboard nav, screen reader, contrast |
| 7.17 | Error handling — global error boundary, form validation messages | 2h | |
| 7.18 | Loading states — skeleton screens for all async data | 2h | |

**Total: ~49 hours (≈ 7 days)**

### Key Technical Decisions

1. **Charting library**: Use `recharts` — React-native, composable, good TypeScript support. Charts: bar charts for headcount, line charts for trends, pie charts for distributions.

2. **Report architecture**: Reports are Server Components that fetch data and render. Export buttons trigger Server Actions that generate CSV/PDF and return download URLs.

3. **Performance targets**:
   - Employee list load: <500ms for 1000 employees
   - Dashboard: <1s initial load
   - Time off calendar: <500ms per month
   - Document search: <300ms

4. **Caching strategy**: Use Next.js `unstable_cache` or React `cache()` for frequently-read, rarely-changed data (departments, locations, policies). Time-sensitive data (balances, requests) always fetched fresh.

---

## Stage 8: Testing & Deployment

**Duration:** 2–2.5 weeks
**Dependencies:** All previous stages substantially complete

### Objectives

- Comprehensive test coverage across critical paths
- Staging environment validation
- Production deployment and monitoring setup
- Documentation for end users and developers

### Testing Strategy

```
Testing Pyramid:
─────────────────────────────
       E2E Tests (Playwright)
      ──────────────────────
     Integration Tests (Vitest)
    ────────────────────────────
   Unit Tests (Vitest) — Services, RBAC, Accruals
  ──────────────────────────────────────────────────
```

### Tasks

| # | Task | Effort | Notes |
|---|------|--------|-------|
| **Testing** | | | |
| 8.1 | Set up Vitest in monorepo (shared config, per-package test scripts) | 2h | |
| 8.2 | Unit tests: RBAC permission checking (`packages/auth`) | 3h | All role×permission combinations |
| 8.3 | Unit tests: Time-off accrual calculator | 4h | Edge cases: mid-year hire, caps, carryover, waiting periods |
| 8.4 | Unit tests: Time-off request validation (balance check, overlap, half-days) | 3h | |
| 8.5 | Integration tests: Employee CRUD service (with test DB) | 4h | Use Supabase local + test seed |
| 8.6 | Integration tests: Time-off request → approval → balance update flow | 4h | |
| 8.7 | Integration tests: Onboarding session creation → task generation | 3h | |
| 8.8 | Integration tests: Document upload + access control | 3h | ✅ Done — 80 unit tests across 8 files (documents, categories, signatures, acknowledgments, dashboard, reports, audit, org-chart) |
| 8.9 | Set up Playwright for E2E tests | 2h | |
| 8.10 | E2E: Auth flow (login → redirect → profile loaded) | 2h | May need test Google account |
| 8.11 | E2E: Employee creation wizard → employee appears in list | 3h | |
| 8.12 | E2E: Time-off request → manager approval → balance updated | 3h | |
| 8.13 | E2E: Portal access — employee sees own data, not others' | 2h | |
| **Deployment** | | | |
| 8.14 | Set up staging environment on Vercel (or similar) | 2h | Connected to staging Supabase project |
| 8.15 | Configure staging Supabase: run all migrations, seed test data | 2h | |
| 8.16 | Set up production Supabase project | 1h | Separate from staging |
| 8.17 | Configure production Google OAuth (Internal app) | 1h | Production redirect URIs |
| 8.18 | Set up production deployment pipeline (Vercel or Docker) | 2h | Auto-deploy from `main` branch |
| 8.19 | Database migration pipeline: staging → production promotion | 2h | `supabase db push` with review |
| 8.20 | Set up monitoring: Vercel Analytics + Supabase Dashboard | 1h | |
| 8.21 | Set up error tracking (Sentry) | 2h | |
| 8.22 | Set up database backups verification | 1h | Supabase does daily backups; verify restore process |
| **Documentation** | | | |
| 8.23 | Developer README — setup, architecture, conventions | 3h | |
| 8.24 | Admin user guide — HR features walkthrough | 3h | |
| 8.25 | Employee user guide — portal features | 2h | |
| 8.26 | API/service layer documentation (TSDoc) | 2h | |

**Total: ~60 hours (≈ 8 days)**

### Key Technical Decisions

1. **Test database**: Use Supabase local (`supabase start`) for integration tests. Each test suite resets the database via `supabase db reset` before running. Alternatively, use transactions with rollback for isolation.

2. **E2E auth**: Google OAuth complicates E2E testing. Options:
   - Use a test Google Workspace account
   - Mock the auth callback in test environment (set a test cookie)
   - Use Supabase's `supabase.auth.admin.createUser()` to create test users
   
   **Recommended**: Service-role user creation for E2E, bypassing OAuth.

3. **Deployment target**: Vercel for Next.js (simplest). Docker/self-host is an option for on-premise Caribbean deployments. The monorepo structure supports both.

4. **Environment promotion**: Staging validates migrations and seed data. Production deployment is manual promotion (merge to `main` triggers deploy, but migrations are applied separately with review).

### Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| E2E tests flaky with real OAuth | High | Use service-role auth bypass for testing; real OAuth only in manual QA |
| Migration failures in production | High | Always test migrations on staging first; keep rollback SQL ready |
| Supabase regional availability | Medium | Choose closest region (US East covers Caribbean latency reasonably); monitor latency |

---

## Timeline Summary

| Stage | Description | Duration (Solo) | Duration (2-Person) | Cumulative |
|-------|-------------|----------------|---------------------|------------|
| 0 | Architecture & Setup | 1 week | 0.5 week | Week 1 |
| 1 | Foundation (Auth, RBAC, Layouts) | 1.5 weeks | 1 week | Week 2.5 |
| 2 | Employee Database | 2 weeks | 1.5 weeks | Week 4.5 |
| 3 | Time Off / Leave Management | 2 weeks | 1.5 weeks | Week 6.5 |
| 4 | Onboarding | 1.5 weeks | 1 week | Week 8 |
| 5 | Self-Service Portal | 1.5 weeks | 1 week | Week 9.5 |
| 6 | Document Management | 2 weeks | 1.5 weeks | Week 11.5 |
| 7 | Reports & Polish | 1.5 weeks | 1 week | Week 13 |
| 8 | Testing & Deployment | 2 weeks | 1.5 weeks | Week 15 |
| | **Buffer (15%)** | **2 weeks** | **1.5 weeks** | |
| | **Total** | **~17 weeks** | **~12 weeks** | |

### Parallelization Opportunities (2-Person Team)

- **Person A** handles backend (Drizzle schemas, services, migrations, business logic)
- **Person B** handles frontend (UI components, pages, forms, UX)
- Stages 4, 5, and 6 can partially overlap since they're relatively independent
- Stage 7 (reports/polish) can start for completed modules while others are in progress

---

## Architecture Decisions Register

| # | Decision | Rationale | Alternative Considered |
|---|----------|-----------|----------------------|
| ADR-001 | Next.js 16 (upgraded from 15) | Server Components/Actions align with hybrid auth architecture; `proxy.ts` replaces middleware | Vite + TanStack Router — would require separate API server |
| ADR-002 | Drizzle ORM (not Prisma, not Supabase JS client) | SQL transparency, lightweight, first-class Supabase/RLS support, TypeScript schema | Prisma (heavier, weaker RLS compat), Supabase client (no server-side auth control) |
| ADR-003 | TypeScript auth as primary, RLS as safety net | Enterprise HR auth is too complex for SQL policies; needs to be testable/debuggable | Pure RLS (book approach) — insufficient for hierarchical RBAC; Pure app-level (no safety net) |
| ADR-004 | Monorepo with pnpm + Turborepo | Shared code (schema, auth, UI), independent deployability, fast builds | Single app — doesn't scale; separate repos — too much overhead |
| ADR-005 | Supabase Storage for documents (not S3 direct) | Integrated with Supabase auth, Storage RLS, simpler setup | Direct S3 — more control but more setup; separate file server — unnecessary |
| ADR-006 | PG computed columns for balances | Ensures consistency; no stale cached values | Application-computed — risk of drift; Materialized views — overkill |
| ADR-007 | Service-layer employment history (not DB trigger) | Needs user context (created_by), reason field, more debuggable | DB trigger — can't easily capture application context |
| ADR-008 | Supabase Realtime for live notifications | Only use case for Supabase JS client; native integration | Polling — laggy; WebSocket server — unnecessary complexity |

---

## Appendix: Database Table Inventory

### Migration 001 (Stage 1: Foundation)
1. `profiles`
2. `allowed_domains`
3. `permissions`
4. `role_permissions`
5. `login_history`
6. `system_settings`
7. `company_info`
8. `audit_log`

### Migration 002 (Stage 2: Employee Database)
9. `divisions`
10. `hr_departments`
11. `locations`
12. `hr_employees`
13. `employment_history`
14. `custom_field_definitions`
15. `custom_field_values`

> **Note:** HR-module tables use the `hr_` prefix. Tables already created:
> `hr_employees`, `hr_departments`, `hr_job_titles`, `hr_employee_addresses`,
> plus `organizations` (unprefixed, shared).

### Migration 003 (Stage 3: Time Off)
16. `time_off_policies`
17. `time_off_balances`
18. `time_off_balance_adjustments`
19. `time_off_requests`
20. `time_off_approval_history`
21. `public_holidays`
22. `time_off_calendar`

### Migration 004 (Stage 4: Onboarding)
23. `onboarding_templates`
24. `onboarding_task_templates`
25. `onboarding_sessions`
26. `onboarding_tasks`
27. `onboarding_task_documents`
28. `onboarding_checklist_items`
29. `onboarding_notifications`

### Migration 005 (Stage 5: Self-Service)
30. `self_service_actions`
31. `profile_change_requests`
32. `notifications`
33. `notification_preferences`
34. `announcements`
35. `announcement_acknowledgments`
36. `directory_privacy`
37. `company_resources`

### Migration 006 (Stage 6: Documents)
38. `document_categories`
39. `document_templates`
40. `documents`
41. `document_access`
42. `document_access_log`
43. `document_acknowledgments`
44. `signature_requests`
45. `signature_request_recipients`
46. `document_expiration_alerts`

**Total: 46 tables** (44 from spec + `audit_log` + `company_info` added in foundation)

---

## Appendix: Key Dependencies (npm packages)

### Core
- `next` 16.x, `react` 19.x, `react-dom` 19.x
- `drizzle-orm`, `drizzle-kit`, `postgres` (postgres.js driver)
- `@supabase/supabase-js`, `@supabase/ssr`
- `typescript` 5.x

### UI
- `tailwindcss` 4.x, `@tailwindcss/typography`
- `shadcn/ui` components (radix primitives)
- `recharts` (charts/dashboards)
- `react-d3-tree` or `@xyflow/react` (org chart)
- `date-fns` (date manipulation, Barbados-friendly formatting)
- `zod` (validation — `drizzle-zod` for schema-derived validators)
- `react-hook-form` (form management)
- `@tiptap/react` (rich text for announcements/templates)

### Testing
- `vitest` (unit + integration tests)
- `@playwright/test` (E2E)
- `@testing-library/react`

### Tooling
- `turbo` (monorepo orchestration)
- `tsup` (package bundling)
- `@sentry/nextjs` (error tracking)

---

## Appendix: Future Considerations (Post-HR Module)

The monorepo structure and service-layer architecture are designed to support additional ERP modules:

- **Payroll** — integrates with employees (compensation) and time-off (balances/deductions)
- **Inventory Management** — poultry-specific: feed, medication, equipment
- **Production Tracking** — egg production, growth metrics, batch management
- **Sales & Distribution** — orders, invoicing, delivery routes
- **Financial Management** — GL, AP, AR, budgeting
- **Compliance & Reporting** — Barbados regulatory requirements

Each module would follow the same pattern: Drizzle schema in `packages/db`, Server Actions co-located in `apps/web/features/<module>/`, pages in `apps/web/app/`. The RBAC system supports new modules via `permissions.module` values.
