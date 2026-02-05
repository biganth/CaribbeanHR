# UI Refactor: Realigning Poultry Pro with shadcn-admin

> **Purpose:** Single source of truth for all UI refactor work to bring Poultry Pro's layout and components back in line with the [shadcn-admin](https://github.com/satnaing/shadcn-admin) template.

## Problem Summary

The Poultry Pro UI has diverged significantly from shadcn-admin. The most critical issue is a **double header** — `(authenticated)/layout.tsx` renders an `AuthHeader` bar, then `(admin)/layout.tsx` renders a second header inside `SidebarInset`, pushing content down and partially hiding it. Beyond that, several key shadcn-admin layout features are missing and the CSS has accumulated non-idiomatic hacks.

---

## Architecture Comparison

### Current Architecture (Broken)

```
(authenticated)/layout.tsx
├── <div min-h-screen flex flex-col>
│   ├── <AuthHeader>              ← HEADER #1 (logo, avatar, logout)
│   └── <main flex-1>
│       └── (admin)/layout.tsx
│           └── <SidebarProvider>
│               ├── <Sidebar> ... </Sidebar>
│               └── <SidebarInset>
│                   ├── <header h-12>  ← HEADER #2 (sidebar trigger, notification bell)
│                   └── <main> {children} </main>
```

**Result:** Two stacked headers = ~100px of chrome. Content is pushed down and partially hidden on shorter viewports.

### Target Architecture (shadcn-admin)

```
(authenticated)/layout.tsx
├── <UserProvider>                 ← Auth check + user context only
│   └── {children}
│       └── (admin)/layout.tsx
│           └── <SearchProvider>
│               └── <SidebarProvider>
│                   ├── <Sidebar>
│                   │   ├── <SidebarHeader> (logo)
│                   │   ├── <SidebarContent> (nav + settings groups)
│                   │   ├── <SidebarFooter> <NavUser /> </SidebarFooter>
│                   │   └── <SidebarRail />
│                   └── <SidebarInset>
│                       ├── <Header fixed>           ← SINGLE HEADER
│                       │   ├── SidebarTrigger
│                       │   ├── Separator (vertical)
│                       │   ├── Search (⌘K)
│                       │   ├── NotificationBell
│                       │   ├── ThemeSwitch
│                       │   └── ProfileDropdown
│                       └── <main> {children} </main>
│               └── <CommandMenu />
```

---

## Component-by-Component Divergence Analysis

### 1. Authenticated Layout (`(authenticated)/layout.tsx`)

| Aspect | Current | shadcn-admin Target |
|--------|---------|-------------------|
| Auth check | Server-side Supabase auth | Same (keep) |
| User data | Passed as props to AuthHeader | Passed via React context (UserProvider) |
| Outer wrapper | `<div min-h-screen flex flex-col>` + `<main flex-1>` | None — just `<UserProvider>{children}</UserProvider>` |
| Header | `<AuthHeader>` with logo, avatar, logout | None — user info goes to sidebar NavUser |

**Files involved:**
- `apps/web/app/(authenticated)/layout.tsx` — strip AuthHeader, add UserProvider
- `apps/web/app/(authenticated)/auth-header.tsx` — DELETE
- `apps/web/components/user-provider.tsx` — NEW

### 2. Admin Layout (`(authenticated)/(admin)/layout.tsx`)

| Aspect | Current | shadcn-admin Target |
|--------|---------|-------------------|
| Header height | `h-12` | `h-16` |
| Header position | Static, inside SidebarInset | Sticky `top-0 z-50` with scroll shadow |
| Header content | SidebarTrigger + NotificationBell only | SidebarTrigger + Separator + Search + NotificationBell + ThemeSwitch + ProfileDropdown |
| SidebarFooter | Settings/Custom Fields/Notifications/Doc Categories links | `<NavUser />` (avatar, name, email, dropdown) |
| Settings links | In SidebarFooter | Moved to SidebarContent as "Settings" SidebarGroup |
| SidebarRail | Missing | Present (enables hover-to-expand collapsed sidebar) |
| SearchProvider | Missing | Wraps layout, manages CommandMenu open state |
| CommandMenu | Missing | `⌘K` / `Ctrl+K` command palette |

**Files involved:**
- `apps/web/app/(authenticated)/(admin)/layout.tsx` — major restructure

### 3. Portal Layout (`(authenticated)/portal/layout.tsx`)

Same divergences as admin layout:
- Header is `h-12` static vs `h-16` sticky with scroll shadow
- Header only has SidebarTrigger + NotificationBell
- SidebarFooter has settings links instead of NavUser
- Missing SidebarRail, SearchProvider, CommandMenu

**Files involved:**
- `apps/web/app/(authenticated)/portal/layout.tsx` — same pattern as admin

### 4. Theme Toggle (`components/theme-toggle.tsx`)

| Aspect | Current | shadcn-admin Target |
|--------|---------|-------------------|
| File name | `theme-toggle.tsx` | `theme-switch.tsx` |
| UI pattern | Simple icon button toggle (light/dark only) | DropdownMenu with Light/Dark/System options |
| System theme | Not supported | Supported via "System" option |
| Visual | Sun/Moon swap animation | Sun/Moon animated trigger + dropdown with Check marks |

**Files involved:**
- `apps/web/components/theme-toggle.tsx` — rename to `theme-switch.tsx`, rewrite

### 5. Missing Components

These components exist in shadcn-admin but are completely absent from Poultry Pro:

| Component | Purpose | Location |
|-----------|---------|----------|
| `Header` | Sticky header with scroll detection + shadow | `components/layout/header.tsx` |
| `NavUser` | Sidebar footer user dropdown (avatar, name, sign out) | `components/layout/nav-user.tsx` |
| `SignOutDialog` | Confirmation dialog for sign out | `components/layout/sign-out-dialog.tsx` |
| `ProfileDropdown` | Header avatar dropdown (profile, settings, sign out) | `components/layout/profile-dropdown.tsx` |
| `Search` | Search button with ⌘K hint | `components/layout/search.tsx` |
| `CommandMenu` | Command palette dialog | `components/layout/command-menu.tsx` |
| `SearchProvider` | Context for command menu open/close state | `components/layout/search-provider.tsx` |

---

## CSS / Theming Analysis

### globals.css — Lines to Remove

These are non-idiomatic CSS hacks that should be replaced with Tailwind classes on components or removed entirely:

| Lines | Selector | Problem |
|-------|----------|---------|
| 128-130 | `.dark .lucide` | Too broad — forces color on all Lucide icons; unnecessary with proper theming |
| 133-135 | `.dark button:hover` | Overrides ALL dark-mode button hovers — breaks shadcn button variants |
| 138-140 | `.notification-bell` | Uses `!important` — hack |
| 142-146 | `.avatar-fallback` | Use Tailwind on the Avatar component instead |
| 148-156 | `.header-button` | Unused custom class with transform scale hack |
| 159-178 | `.sidebar-inset`, `.main-content`, `.header-search` media queries | Unused custom class selectors |
| 180-188 | `.flex-container`, `.flex-1-min-w-0` | Use Tailwind `flex`, `min-w-0` directly |
| 198-208 | `.responsive-grid` | Use Tailwind grid classes on components |

### globals.css — Lines to Keep

| Lines | Selector | Reason |
|-------|----------|--------|
| 5-67 | `:root` and `.dark` CSS variables | Core theme tokens — correct and needed |
| 69-76 | Base border/body styles | Standard shadcn base layer |
| 78-94 | Dark scrollbar styles | Good UX, consistent with Horizon UI theme |
| 97-99 | `.dark [data-radix-popper-content-wrapper]` | Needed for dropdown z-index |
| 101-106 | `.dark .dropdown-content` | May be needed; verify during cleanup |
| 108-115 | `.gradient-card-light/dark` | Used by dashboard gradient cards |
| 117-124 | `.brand-gradient`, `.brand-gradient-hover` | Used by brand elements |
| 191-319 | Table wrapper, chart styles | Used by dashboard charts and data tables |

### CSS Variables: HSL vs OKLCH

shadcn-admin has moved to OKLCH color format, but our entire component library (49 installed shadcn components) uses HSL. Converting would require touching every component. **Decision: Keep HSL.** Our variables work correctly.

### Tailwind Config

`tailwind.config.ts` is correct — brand/navy/gray color scales and sidebar tokens are used throughout. No changes needed.

---

## Execution Order

1. **Phase 1 — Fix Double Header** (critical, do first)
   - Remove AuthHeader from authenticated layout
   - Create UserProvider context
   - Update layout test

2. **Phase 2 — Create Shared Layout Components** (no inter-dependencies)
   - Header, NavUser, SignOutDialog, ProfileDropdown
   - ThemeSwitch (rename + rewrite)
   - Search, CommandMenu, SearchProvider

3. **Phase 3 — Integrate into Admin & Portal Layouts** (depends on Phase 1 + 2)
   - Wire new header, NavUser, SidebarRail into both layouts
   - Move settings links from SidebarFooter to SidebarContent

4. **Phase 4 — CSS Cleanup** (independent, after Phase 3)
   - Remove hacky selectors from globals.css
   - Verify no visual regressions

5. **Phase 5 — Wire SearchProvider + CommandMenu** (depends on Phase 2 + 3)
   - Wrap layouts in SearchProvider
   - Add CommandMenu

---

## Test Strategy

Each issue includes TDD verification steps:
1. Write/update tests before or alongside implementation
2. `pnpm turbo build` must pass after each phase
3. `pnpm --filter web test` must pass after each phase
4. Visual verification checklist per issue

---

## File Inventory

### New Files (8)
1. `apps/web/components/user-provider.tsx`
2. `apps/web/components/layout/header.tsx`
3. `apps/web/components/layout/nav-user.tsx`
4. `apps/web/components/layout/sign-out-dialog.tsx`
5. `apps/web/components/layout/profile-dropdown.tsx`
6. `apps/web/components/layout/search.tsx`
7. `apps/web/components/layout/command-menu.tsx`
8. `apps/web/components/layout/search-provider.tsx`

### Modified Files (6)
1. `apps/web/app/(authenticated)/layout.tsx`
2. `apps/web/app/(authenticated)/layout.test.tsx`
3. `apps/web/app/(authenticated)/(admin)/layout.tsx`
4. `apps/web/app/(authenticated)/portal/layout.tsx`
5. `apps/web/components/theme-toggle.tsx` (rename to `theme-switch.tsx`)
6. `apps/web/app/globals.css`

### Deleted Files (1)
1. `apps/web/app/(authenticated)/auth-header.tsx`
