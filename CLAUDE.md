# Poultry Pro — Claude Code Project Instructions

## Project Overview

Poultry Pro is an ERP system for poultry operations in Barbados/Caribbean, starting with the HR module. Monorepo using pnpm workspaces + Turborepo.

- **Framework:** Next.js 16 (proxy.ts, not middleware.ts)
- **Database:** Supabase PostgreSQL + Drizzle ORM
- **Auth:** Supabase Auth (Google OAuth), server-side only
- **Packages:** `packages/db`, `packages/auth`, `packages/ui`, `packages/types`
- **HR tables use `hr_` prefix:** `hr_employees`, `hr_departments`, `hr_job_titles`, `hr_employee_addresses`

## Git Workflow

- **Commit directly to main.** No feature branches or PRs unless explicitly requested.
- A post-commit hook automatically runs build + tests + diff review in the background.
- When the hook reports back, follow the review response protocol below.

## Post-Commit Review Response Protocol

When the post-commit review hook returns results:

### If build passes and tests pass:
- Acknowledge briefly (e.g., "Review passed") and continue working.

### If build fails:
- **Fix immediately** with a follow-up commit on main (fix-forward).
- Do not amend the previous commit.

### If tests fail:
- **If the fix is obvious** (typo, missing import, small logic error): fix-forward with a new commit.
- **If the fix is non-trivial** (architectural issue, design problem, unclear cause): create a GitHub issue with `needs-review` label describing the failure, then continue with current work.

### If the diff review reveals concerns:
- **Minor style/quality issues:** fix-forward in the next commit if convenient, otherwise ignore.
- **Security issues or bugs:** fix-forward immediately.
- **Architectural concerns:** create a GitHub issue with `needs-review` label.

## Build Commands

```bash
pnpm turbo build              # Build all packages
pnpm turbo build --filter=web # Build web app only
pnpm turbo test               # Run all tests
```

## Key Directories

- `apps/web/` — Next.js 16 app (flat structure, no src/)
- `apps/web/app/` — App Router pages
- `apps/web/components/` — UI components
- `apps/web/proxy.ts` — Auth route protection
- `packages/db/src/schema/` — Drizzle table definitions
- `packages/auth/src/` — Auth utilities, RBAC, action wrapper
- `supabase/migrations/` — SQL migrations (RLS, triggers)
- `docs/` — PRD and architecture docs
