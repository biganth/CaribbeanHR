# Poultry Pro — Claude Code Project Instructions

## Project Overview

Poultry Pro is an ERP system for poultry operations in Barbados/Caribbean, starting with the HR module. Monorepo using pnpm workspaces + Turborepo.

- **GitHub:** `biganth/PoultryPro`
- **Framework:** Next.js 16 (proxy.ts, not middleware.ts)
- **Database:** Supabase PostgreSQL + Drizzle ORM
- **Auth:** Supabase Auth (Google OAuth), server-side only
- **Packages:** `packages/db`, `packages/auth`, `packages/ui`, `packages/types`
- **HR tables use `hr_` prefix:** `hr_employees`, `hr_departments`, `hr_job_titles`, `hr_employee_addresses`

## Git Workflow

- **ALWAYS `git pull origin main` before starting any work.** This ensures you have the latest code.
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
pnpm --filter web test        # Run web app tests
pnpm --filter @poultry-pro/auth test  # Run auth package tests
```

## shadcn/ui Setup

This project is based on [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin). The shadcn-admin template includes customized components (RTL support, modified scroll-area/sonner/separator, etc.) that we want to preserve.

### Configuration

- **Style**: `default`
- **Base Color**: `neutral`
- **CSS Variables**: HSL format in `apps/web/app/globals.css`
- **Config**: `apps/web/components.json`
- **Icon Library**: `lucide`

### Component Locations

| Path | Purpose |
|------|---------|
| `apps/web/components.json` | shadcn CLI configuration (single source of truth) |
| `apps/web/components/ui/` | shadcn primitive components (49 installed) |
| `apps/web/app/globals.css` | Global styles + CSS variables |
| `apps/web/lib/utils.ts` | `cn()` utility function |
| `packages/ui/` | Custom composite components only (NOT shadcn primitives) |

### Adding New Components

Always run from the `apps/web/` directory:

```bash
cd apps/web && pnpx shadcn@latest add <component-name>
```

### Rules

1. **Never create a second `components.json`** — `apps/web/components.json` is the only shadcn config.
2. **Never install shadcn primitives into `packages/ui/`** — this caused style duplication and theme conflicts in a prior project (helm). All shadcn primitives live in `apps/web/components/ui/`.
3. **`packages/ui/` is for custom composite components only** — things like DataTable, FormField wrappers, PageHeader, etc. that build on top of shadcn primitives.
4. **Verify `components.json` matches `globals.css`** — if the config drifts from the actual CSS variables, `shadcn add` will generate mismatched components.

## Key Directories

- `apps/web/` — Next.js 16 app (flat structure, no src/)
- `apps/web/app/` — App Router pages
- `apps/web/components/` — UI components
- `apps/web/proxy.ts` — Auth route protection
- `packages/db/src/schema/` — Drizzle table definitions
- `packages/auth/src/` — Auth utilities, RBAC, action wrapper
- `supabase/migrations/` — SQL migrations (RLS, triggers)
- `docs/` — Project documentation:
  - `docs/hr-spec.md` — **PRD**: HR System POC Technical Specification (requirements, features, target market)
  - `docs/implementation-plan.md` — Staged implementation roadmap (Stages 0–8)
  - `docs/architecture-overview.md` — High-level architecture decisions
  - `docs/schema-architecture-research.md` — Database schema design research
