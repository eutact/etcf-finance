# ETCF Finance

**Version 0.2.0 · reviewed locally, 9–10 December 2026.** Source repository: [eutact/etcf-finance](https://github.com/eutact/etcf-finance), branch `main`. Follow the [production launch guide](docs/production-launch.md) for Supabase, Google Workspace and Vercel setup for `finance.edmontontamilcatholics.ca`. The live registration link and temporary test data are not bundled with the application.

A simple internal monthly Tamil Mass collection and expense tracker for Edmonton Tamil Catholic Family. All project files are inside `etcf-finance/`; the public website and Sanity CMS are separate.

## Local review

Use Node.js 24 LTS:

```sh
cd etcf-finance
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**. Without Supabase configuration, development offers fictional **Finance coordinator (Manager)**, **Committee member (Viewer)** and **Administrator (Admin)** accounts. No password is needed. Demo records and uploaded files stay in this browser; do not enter real financial information.

Production builds never enable demo authentication. Missing production configuration leaves sign-in closed.

## Four everyday actions

- **Import Sheet:** add/open a Monthly Mass, paste a private Google Sheet URL or upload CSV/XLSX, preview, import. Known columns are remembered; changed or ambiguous headings prompt a check.
- **Find Family:** the Mass opens directly to a large family/email/phone search and Paid / Not Paid / Partial filter.
- **Record Payment:** enter the actual amount or a calculation, choose the method and Save Payment. Suggestions are optional and preserved historical rates stay intact.
- **Add Expense:** enter the expense, Take Photo or Upload from Device, preview proof and Save Expense once.

Navigation is Dashboard, Monthly Masses, Expenses, Reports and Settings. Split payments, corrections, period review, historical exports and administrative functions remain available without interrupting ordinary monthly work.

See **[simplification review notes](docs/simplification-review.md)** for the new workflows, keep/merge/remove decisions, screens changed, assumptions and local-only database migrations. Help & FAQs is available from the header and sidebar footer.

## Architecture

Vite + React + TypeScript + Tailwind, with React Router, TanStack Query/Table, React Hook Form/Zod and Lucide. The domain layer uses integer cents and an exact bounded calculator. Repository adapters separate fictional IndexedDB data/files from production Supabase RPC, Auth and private Storage. Authenticated Vercel functions read private Google Sheets without exposing service-account credentials.

Normalized records for Masses, families, payments, expenses, attachments, authorized users, historical rates, imports and append-only audit remain protected by database constraints and RLS. New expense/proof metadata is saved atomically; raw import values and prior financial history remain available. No online payment collection or OCR is implemented.

```text
src/app/             routing, providers and fail-closed configuration
src/components/      quick payments, receipt picker, forms, proof and reports
src/pages/           simplified monthly workflows and settings
src/domain/          cents, calculations, permissions, validation and commands
src/help/            shared contextual explanations and FAQs
src/repositories/    demo and production finance/storage/mapping adapters
src/services/        file validation and PDF/XLSX/CSV exports
api/, server/        authenticated Google Sheets and integration endpoints
supabase/            eight ordered migrations and first-admin bootstrap
public/              approved logo and fictional samples
tests/               domain, database, production-access and browser checks
docs/                original briefs, review notes and production setup
artifacts/           ignored local logs and screenshots
```

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Playwright supports Chrome desktop/tablet/phone plus optional Firefox/WebKit with `ETCF_CROSS_BROWSER=1`. Install test browsers using `npx playwright install chromium firefox webkit`, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a local Chrome executable. Tests use fictional data.

With a build made without Supabase variables, start `npm run preview -- --port 5174` and run `npm run test:production` to verify closed production access.

## Production remains separate

The source changes were approved for `main` on 10 December 2026. Production provisioning and launch remain separate manual steps. [Production setup](docs/production-setup.md) covers Supabase migrations, the approved-user bootstrap and Auth hook, Google Workspace OAuth, private Sheets service-account sharing, environment variables and a separate Finance Vercel project.

Keep secrets server-side; never put a service-role key or Google private key in `VITE_*` variables. A Supabase service-role key is not needed by this application. Private invoice binaries are not embedded in detailed workbooks. Follow the live acceptance gate before entering real finances.
