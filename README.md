# Plutus HR System — Frontend

Next.js (App Router) frontend for [`plutus-hr-system`](https://github.com/oghenenoghie/plutus-hr-system), the FastAPI backend for Plutus Technologies' compliance-native payroll and HR platform.

## Stack

- **Next.js 16** (App Router, TypeScript, client-rendered auth/data — no server-side session)
- **Tailwind CSS v4**, themed with the "Ledger" design system (see `src/app/globals.css`)
- **Manrope** via `next/font/google`
- Plain `fetch` against the FastAPI backend — no data-fetching library

## Getting started

```bash
npm install
cp .env.example .env.local   # point NEXT_PUBLIC_API_BASE_URL at your backend
npm run dev
```

The app expects `plutus-hr-system` running locally (default `http://localhost:8000/api/v1`) with at least one seeded `Account` + `Membership` to sign in with. To preview the UI without a backend at all, set `NEXT_PUBLIC_MOCK_MODE=1` in `.env.local` — every screen renders from `src/lib/api/mock-fixtures.ts` and skips login entirely.

## Structure

```
src/
  app/
    login/               sign-in screen
    (app)/                admin/manager shell: sidebar nav + dashboard, employees,
                          payroll, leave, expenses, loans, benefits, contractors,
                          reports, settlement, simulation, analytics
    me/                   employee self-service surface (single page, no admin nav)
  components/
    layout/               Sidebar (collapsible) and phone menu, TopBar, account menu,
                          Breadcrumbs, PageHeader
    ui/                   Card, Badge, Button, Input, Table, KpiTile, Avatar, ...
    analytics/            analytics shell, filter bar, KPI cards, chart cards,
                          drill-down drawer, and the SVG charts in charts/
    employee-picker.tsx   shared employee <select> used by benefits/settlement/simulation
  lib/
    api/                  apiFetch client (token refresh, 401 handling) + typed endpoints
    auth/                 token storage, AuthProvider/useAuth, route AuthGate
    types.ts              TypeScript mirror of the backend's Pydantic schemas
    format.ts             money in the organisation's currency (whole units), dates, initials
    nav.ts                role → nav item mapping
    analytics/            analytics types, API calls, URL filters, formatting
```

## Analytics & Insights

`/analytics` and its nine section pages (workforce, payroll, attendance, leave, recruitment, performance, compliance, financial, custom reports) render the backend's `/api/v1/analytics` responses. Every figure is computed on the server; the screens only format and draw it.

- **Filters** live in the URL, under the API's own parameter names, so a view can be bookmarked or shared, and the section tabs keep them (`src/lib/analytics/filters.ts`).
- **Access:** the tabs and pages follow `GET /analytics/access`. A hidden tab is a convenience; the API refuses the data either way.
- **Charts** are plain SVG with no chart library. Each one works from the keyboard, announces the focused point, and has a table view.
- **Drill-down and export:** every KPI and chart with a dataset opens its source records in a drawer, and exports CSV, XLSX or PDF from the API.

Metric definitions and the security model are in the backend's `docs/analytics-metrics.md` and `docs/analytics-security.md`.

## Countries

An organisation chooses its country at sign-up (any of the six Plutus lists) and can change it in Setup & Onboarding until it has a pay run or a posted ledger line. `/auth/me` gives every role the country, its currency and whether payroll is available there:

- **Currency.** Every amount is formatted, and every amount input read, in that currency (`formatMoney` and `toMinorUnits` in `src/lib/format.ts`), including currencies with no minor unit (RWF, XOF).
- **Payroll.** Where the country's tax rules aren't approved yet, payroll-only menu items are hidden and their screens show a notice instead (`payrollOnly` in `src/lib/nav.ts`, `src/components/payroll-unavailable.tsx`). The API refuses those calculations either way.
- **Nigerian-only fields.** States, PFA, NHF, RC number and default federal holidays appear only for Nigeria; elsewhere a region is free text (`src/components/region-field.tsx`).

## Auth model

The backend issues JWT access/refresh token pairs from `POST /auth/login` (no cookies). This app:

1. Stores both tokens in `localStorage` (`src/lib/auth/token-store.ts`).
2. Attaches `Authorization: Bearer <access_token>` to every request.
3. On a `401`, transparently calls `POST /auth/refresh` once and retries; if that fails, clears the session and redirects to `/login`.

Roles are `admin`, `payroll_manager`, `manager`, `employee` (from `GET /auth/me`). Admin/payroll_manager/manager land in the sidebar shell at `/dashboard`; `employee` lands on the single-surface self-service page at `/me`. `AuthGate` (`src/lib/auth/auth-gate.tsx`) enforces this client-side — the real authorization boundary is the backend's RLS + `require_roles`, not this nav filter.

## Design system

Colors, type scale, spacing and component patterns follow Plutus's "Ledger" design system — flat, bordered, institutional, no shadows, whole-unit currency (₦ in Nigeria, the ISO code elsewhere). Tokens live as CSS custom properties in `src/app/globals.css` and are exposed to Tailwind via `@theme inline` (`bg-primary`, `text-good`, `rounded-card`, etc.).

## What's scaffolded vs. stubbed

Every backend list/read endpoint is wired up and rendering real data. Write actions are wired where they're a single click (leave/expense approvals, statutory filing/remittance, benefit lookups). Multi-field create forms are available for **New Employee** (`/employees/new`), **New Pay Run** (`/payroll/new`), employee loan requests, employee benefit applications and employee expense claims. Expense claim submission includes receipt URL and payment-method options.
