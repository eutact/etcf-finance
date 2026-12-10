# Production setup — do after local review

For the confirmed Finance domain, administrator email and step-by-step dashboard setup, follow the [production launch guide](production-launch.md), prepared 9 December 2026 for version 0.2.0. This document provides the underlying architecture and live acceptance gate.

This is a separate internal application. Its root directory is `etcf-finance`, not `etcf` and not `etcf-cms`. The repository contains production adapters and executable SQL migrations; an actual Supabase project, Google Workspace OAuth configuration and deployed Vercel functions have not been provisioned or tested with live credentials.

## 1. Supabase

Use an isolated project for Finance. Enable Google OAuth in Supabase Authentication using the ETCF organization's approved Google Cloud OAuth client. Configure the Google callback URL shown by Supabase, the final Finance site URL, and only the exact application login redirect URLs you use. Do not enable an unrestricted public email/password registration flow.

Apply the eight SQL files in `supabase/migrations/` in filename order using the Supabase CLI migration workflow or SQL editor. They depend on the Supabase-provided `auth`, `storage`, `authenticated`, `anon` and `supabase_auth_admin` schemas/roles. These files are for a fresh Finance schema. Test and back up before applying them to an existing database.

The database contains no activated accounts initially. In a single privileged SQL session, set `etcf.bootstrap_email` and `etcf.bootstrap_name` to the real first administrator's ETCF address and name, then run `supabase/bootstrap-admin.sql`. Example syntax is in that file; it rejects non-ETCF addresses and refuses to run once an active administrator exists. Review that email carefully before executing. Authorize all subsequent users through Admin → Users.

Configure **Auth → Hooks → Before User Created** to use `public.finance_before_user_created`. The migrations also include an `auth.users` trigger as defense in depth. Creation/sign-in is not equivalent to Finance access: all reads and writes re-check the active allowlist and verified exact ETCF email. The Google `hd` parameter only improves the login experience and is not trusted as authorization.

The latest two migrations also add remembered import mappings and the atomic expense/proof save used by the revised UI. Apply all eight before using the production adapter.

The migrations create a **private** `finance-invoices` Storage bucket, limited to PDF/PNG/JPEG/WebP and 10 MB. Do not make it public or add permissive policies. Receipts use short-lived signed links. Linked objects cannot be overwritten or deleted by ordinary clients. Maintain a separate administrator backup/retention policy for records and supporting objects.

The frontend listens for `audit_logs` changes and also refreshes repository state on focus/refetch. Optionally add `public.audit_logs` to the `supabase_realtime` publication for prompt multi-user refresh; RLS still applies. Verify deactivation and permission changes using a second browser with an existing session.

Before recording real finances, create the organization's **confirmed** rate schedule in Admin → Rates. Local fictional rates are not copied to production.

## 2. Environment variables

Copy `.env.example` to `.env.local` only for local production-integration testing. Never commit credentials. In Vercel set:

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_APP_MODE=production` | Browser build | Explicit production mode; built assets cannot use demo auth regardless of this value |
| `VITE_SUPABASE_URL` | Browser build | Public Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser build | Public `sb_publishable_…` key or legacy `anon` key |
| `SUPABASE_URL` | Server | Same Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Server | Same public key; API requests use the caller's JWT and RLS |
| `APP_ORIGIN` | Server | Exact Finance origin, e.g. `https://finance.edmontontamilcatholics.ca`, without trailing slash |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Server only, optional | Full service-account JSON for private Google Sheets imports |

A Supabase **service-role key is not required** by the application. Never put a service-role key, Google private key or other secret in any `VITE_*` variable. The browser configuration rejects secret/service-role Supabase keys. Build variables must be present before the frontend is built.

## 3. Private Google Sheets

Enable the Google Sheets API in an organization-controlled Google Cloud project. Create a dedicated service account with access only to the registration sheets needed by Finance. Share each source spreadsheet with the service account's `client_email` as **Viewer**. Keep the sheet private; do not publish it to the web.

Store the service-account JSON only in `GOOGLE_SERVICE_ACCOUNT_JSON` on the server. The application requests the read-only Sheets OAuth scope. Imports are restricted to active Admin/Manager accounts. The API validates an HTTPS `docs.google.com/spreadsheets/d/...` URL and a tab name, then calls a fixed `sheets.googleapis.com` endpoint; it never fetches the user-supplied URL. Reads are bounded to 5,000 data rows, 60 columns and a 4 MB response. The source tab must have headers in its first row. Use smaller CSV/XLSX batches when limits are exceeded.

In local demo mode use **Use fictional sample registrations**, CSV or XLSX. Plain `vite dev` does not run Vercel Node functions; use a correctly configured Vercel deployment or Vercel's local function runtime to test the private Sheets integration. Missing Sheets credentials leave CSV/XLSX usable and show a useful configuration message.

## 4. Vercel

Create a separate Vercel project with **Root Directory `etcf-finance`** and Node.js **24.x**. Framework: Vite. Install: `npm ci`. Build: `npm run build`. Output: `dist`.

`vercel.json` supplies SPA routing while preserving `/api/*`, security headers, a restrictive CSP and `noindex`/no-store headers. Vercel deploys the TypeScript functions in `api/`. If using a custom Supabase domain, update CSP `connect-src` and `img-src` deliberately to include that exact host.

Add only the approved internal Finance domain and its exact OAuth redirects. Keep credentials separate across Preview/Production. Do not point this project at the public website's domain or change Sanity settings. No Resend integration is required and this application sends no email.

## 5. Live acceptance gate

Before real data entry, use designated test accounts and fictional records to verify:

- Personal Gmail, lookalike domains, unlisted ETCF accounts and deactivated users are denied.
- Viewer cannot mutate data through UI, RPC or direct table access. Manager cannot administer users/rates. The final Admin cannot be removed.
- CSV/XLSX and a shared private Sheet import correctly; private Sheets credentials never appear in browser bundles or responses.
- Upload, preview and original download work for real Supabase private receipts, signed URLs expire, and anonymous access is denied.
- Two sessions see financial changes and a revoked user's existing session loses access.
- Rates, calculator, split totals, duplicate retries, corrections, exports, close/reopen and append-only audit match approved business rules.
- PDF/print output and full year-end workbook are reviewed by a maintainer. Establish backup, restore, record retention and access review procedures.

Only after this gate should real finances be entered. Local PostgreSQL tests validate application SQL, but do not replace live verification of Supabase Auth, Storage, Realtime, Google OAuth and Vercel configuration.

References used for the implementation: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [before-user-created hooks](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook), [SheetJS installation](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/), [Vercel Node functions](https://vercel.com/docs/functions/runtimes/node-js).
