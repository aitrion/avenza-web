# avenza-web

The web app for **AVENZA**, a multi-shop retail platform. One Next.js application with three separate areas:

| Area                       | Path              | Who                                                               | Status                                                |
| -------------------------- | ----------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| Customer marketplace       | `/`               | Shoppers: PIN-code shop discovery, catalogue, cart, pickup orders | Home, public pages, auth pages, `/account`            |
| Business dashboard and POS | `/business`       | Shop owners and employees                                         | Shop picker, settings, employees, products, inventory |
| Platform admin             | `/platform-admin` | AVENZA operations                                                 | Guarded shell, dashboard placeholder                  |

All data comes from the Go API (`avenza-backend`) at `/api/v1`. The Flutter apps use the same API.

> **Status:** V1 milestones 1 to 3. M1: design system (D18), public header, footer and home page, and the full auth flow (register with email OTP, login, session restore, refresh, logout, forgot and reset password, change password, invitations including existing-account acceptance) with role-based routing and area guards. M2: the platform-admin console (dashboard, shops with onboarding, validity, suspend/activate and owner invitations, customers, platform settings and account, audit log) and the business shop settings (profile, GST, invoice, marketplace, payments with UPI QR and bank details) and employees (invite, permissions, disable/enable), with permission-filtered navigation. M3: products (add, edit with optimistic concurrency, deactivate), categories, inventory (summary, low-stock alerts, stock in, adjustments) and stock movements. Later sections show "Soon". See `avenza/V1_BUILD_SPEC.md` and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Concern              | Choice                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| Framework            | Next.js 16 (App Router, Turbopack), React 19, TypeScript 6 (strict)                                        |
| UI                   | Tailwind CSS 4, shadcn/ui (Radix primitives), lucide icons, Inter                                          |
| Server state         | TanStack Query 5                                                                                           |
| Client state         | Zustand 5 (small, non-sensitive state only)                                                                |
| Forms and validation | React Hook Form 7 + Zod 4                                                                                  |
| Quality              | ESLint 9 (next, typescript, jsx-a11y, react-hooks, TanStack Query), Prettier 3, Vitest 5 + Testing Library |

## Getting started

### Prerequisites

- Node.js 22.22.2+ (see `.nvmrc`) and npm 10+
- The backend running locally for live data: see `avenza-backend/README.md` (`make run`, API on `http://localhost:8080`)

### 1. Install and configure

```bash
npm ci
cp .env.example .env.local
```

`.env.local` is git-ignored. Never commit `.env*` files other than `.env.example`.

### 2. Run

```bash
npm run dev
```

Open:

- http://localhost:3000 (home), `/login`, `/register`, `/account`
- http://localhost:3000/business (needs a shop membership)
- http://localhost:3000/platform-admin (needs a super admin)
- http://localhost:3000/status (calls `GET /api/v1/health` through the proxy: shows Operational, Degraded or Unreachable)

The browser never calls the Go API directly. Next.js proxies `/api/v1/*` to `API_ORIGIN`, so cookies stay first-party and no CORS is involved.

## Environment variables

| Variable     | Scope       | Required | Example                 | Purpose                                                                    |
| ------------ | ----------- | -------- | ----------------------- | -------------------------------------------------------------------------- |
| `API_ORIGIN` | server-only | yes      | `http://localhost:8080` | Origin of the Go API that `/api/v1/*` is proxied to. Origin only, no path. |

- Validated with Zod in `src/config/env.ts` when Next.js loads `next.config.ts`, so `dev`, `build`, `start` and `typegen` fail fast with a readable message.
- The proxy destination is fixed at build time: changing `API_ORIGIN` in production requires a rebuild.
- There are no `NEXT_PUBLIC_*` variables. Never put secrets in one: they are inlined into the browser bundle.

## Scripts

| Command                           | What it does                              |
| --------------------------------- | ----------------------------------------- |
| `npm run dev`                     | Dev server on port 3000                   |
| `npm run build`                   | Production build (type-checks too)        |
| `npm start`                       | Serve the production build                |
| `npm run lint`                    | ESLint, zero warnings allowed             |
| `npm run lint:fix`                | ESLint with autofix                       |
| `npm run typecheck`               | Generate route types, then `tsc --noEmit` |
| `npm run format` / `format:check` | Prettier write / check                    |
| `npm test`                        | Vitest, run once                          |
| `npm run test:watch`              | Vitest in watch mode                      |
| `npm run check`                   | lint + typecheck + format:check + test    |

CI (`.github/workflows/ci.yml`) runs a single job named **`ci`**: `npm ci`, lint, typecheck, format check, tests and build.

## Project layout

```
src/
  app/                    routes (App Router)
    (customer)/           /            public layout: site header + footer; home, shops, about, contact
      (auth)/             /login /register /verify-email /forgot-password /reset-password /invite/[token]
      account/            /account     customer dashboard shell (guarded)
    business/             /business    guarded dashboard shell, shop picker; [shopId]/ dashboard, settings, employees, products, inventory
    platform-admin/       /platform-admin  dashboard, shops, customers, settings, audit log
    status/               /status      API health page
  components/
    ui/                   shadcn/ui components (owned source)
    brand/                BrandLogo
    dashboard/            DashboardHero, KpiTile, DashCard, ShortcutTile
    data/                 StatusBadge, Avatar, SearchBar, MobileList/DesktopTable, Pagination, FilterTabs, DetailList, QrCode
    feedback/             Toast, ConfirmDialog
    forms/                TextField, PasswordField, SelectField, TextareaField, SwitchField, FormAlert, SubmitButton
    layout/               DashboardShell, SideNav, BottomNav, PageHeader, ComingSoon, nav types
    site/                 SiteHeader, SiteFooter, PublicPageHero
    states/               shared loading, error, empty, permission-denied states + QueryState
  config/env.ts           environment schema
  features/<feature>/     feature code: api, queries, schemas, hooks, components (auth, shops, admin, shop-settings, employees, catalog, inventory, health)
  hooks/                  shared hooks (useActiveMembership, useListParams, useDebouncedValue)
  lib/api/                the API client (the only code allowed to call fetch)
  lib/query/              QueryClient factory and retry policy
  lib/format/             display formatting (money in paise, dates)
  lib/constants/          Indian states, GST rates, business types
  lib/payments/           UPI payment links
  lib/navigation/         hard navigation (sign-out reload)
  stores/                 Zustand stores for small client state
  validations/            shared Zod primitives
  test/                   test setup and helpers
docs/                     architecture, conventions, design system
```

## Documentation

| Doc                                    | Contents                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| [ARCHITECTURE](docs/ARCHITECTURE.md)   | Areas and layouts, API proxy, API client, auth session, state, security      |
| [CONVENTIONS](docs/CONVENTIONS.md)     | Code organisation, query keys, errors, forms, states, accessibility, testing |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) | Design tokens, contrast, components, responsive rules                        |

The API contract lives in the backend: `avenza-backend/api/openapi.yaml` and `docs/API_CONVENTIONS.md`.
