# End-to-end tests

Playwright tests drive Plutus through its real screens against a running API and an isolated test database. They cover inventory lifecycle and permissions, Analytics & Insights, country-specific payroll setup, fixed assets, dashboard behaviour, accessibility, responsive layouts and client-side regression fixes.

## Safety requirements

**Never point these tests at production.** Global setup creates an organisation and users; the specs create employees, payroll data and inventory transactions.

Before any test data is created, global setup now requires:

```bash
E2E_CONFIRM_NON_PRODUCTION=1
```

This is an explicit operator acknowledgement, not a substitute for isolation. The setup also rejects Plutus production addresses (`plutusng.com` and its subdomains, the production API named in `.env.production`, and Railway `-production` domains) and requires HTTPS for remote targets. The checks live in `e2e/target-guard.ts`. Use a disposable database and a non-production frontend/API environment only.

## Existing coverage

| Spec | Covers |
|---|---|
| `inventory-lifecycle.spec.ts` | Item and warehouse setup, purchase orders, approvals, goods receipt, stock balance and movement history, stock issue, valuation/journal reconciliation, transfers, stocktakes, adjustments and report export |
| `inventory-permissions.spec.ts` | Auditor read-only access and HR manager inventory restrictions, both in the UI and API |
| `analytics.spec.ts` | Payroll analytics reconciliation, filters, drill-down, CSV export, keyboard/chart access, axe accessibility and phone-width layout, role restrictions |
| `countries.spec.ts` | Payroll country catalogue, Kenya/KES setup, tax settings, country switching, API validation and role restrictions |
| `fixed-assets.spec.ts` | Opening balances, accumulated depreciation, depreciation history, register totals and balance-sheet reconciliation |
| `inventory-ux.spec.ts` | Inventory page accessibility, phone-width overflow, modal focus and Escape handling |
| `dashboard.spec.ts` | Dashboard sections, failed requests, accessibility, range and period controls, keyboard search, modal behaviour and role-aware data |
| `client-fixes.spec.ts` | Targeted frontend regression coverage for previously fixed client issues |

`global-setup.ts` creates one disposable organisation per run (admin, auditor and HR manager) and saves browser storage state under `e2e/.auth/` (git-ignored). Tests share that organisation and run sequentially.

## Local execution

Use a dedicated PostgreSQL database, never a production database. The API must use the ordinary application database role so row-level security is enforced.

1. Provision and migrate a dedicated database using the backend runbook.
2. Start the backend against that database with `REQUIRE_RLS_ENFORCED=true`.
3. Build and start the frontend against that backend.
4. Install Chromium once and run the suite:

```bash
npx playwright install chromium
E2E_CONFIRM_NON_PRODUCTION=1 npm run test:e2e
```

Default URLs are `http://localhost:3000` and `http://localhost:8000/api/v1`. Override with `E2E_BASE_URL` and `E2E_API_URL` when using an isolated remote test environment.

Useful commands:

```bash
npm run test:e2e                 # headless full suite
npm run test:e2e:headed          # watch the browser
npm run test:e2e:debug            # Playwright inspector
npm run test:e2e:report           # open the latest HTML report
```

## On-demand GitHub Actions run

The `Playwright E2E` workflow is manual-only. It accepts the URL of an already-running isolated frontend and API, requires an explicit confirmation that both point to a disposable test environment, installs Chromium, runs the full suite and uploads the HTML report plus traces/screenshots as an artifact.

It does not build, deploy, or modify any application environment. The target environment and database must already be provisioned and available to the GitHub runner.

The API allows five sign-ups per hour per address; each test run creates one organisation. If setup receives HTTP 429, wait for the limit to reset or restart the isolated API.

## Reports and artifacts

The Playwright configuration records screenshots and traces on failure. In CI, it emits the list and HTML reporters. Never commit `e2e/.auth/`, test credentials, or generated reports.
