# Finance production launch guide

Prepared for local review on **9 December 2026**, version **0.2.0**. No deployment or production provisioning has been performed.

| Decision | Value |
| --- | --- |
| Application origin | `https://finance.edmontontamilcatholics.ca` |
| First administrator | `admin@edmontontamilcatholics.ca` |
| Financial year default | January 1–December 31 |
| Change financial year | Admin → Settings → System settings → Financial year starts in |
| Access administration | Admin → Settings → Users & roles |
| Runtime | Node.js 24.x; `.nvmrc` included |

January is a straightforward calendar-year default, not a universal nonprofit requirement. Confirm it against ETCF’s existing accounting period and governing documents. Changing the start month changes report ranges, not saved transaction dates. Offering and intention rates still need your confirmation; production starts without fictional demo rates.

## 1. Put the reviewed code in the intended repository

The Finance folder was connected to [eutact/etcf-finance](https://github.com/eutact/etcf-finance) on `main` on 10 December 2026, and its source changes were approved for commit and push using Ruban Peppin’s configured Git identity. The original 9 December review was performed before Git metadata was available. Production provisioning and deployment remain separate from this source handoff.

The About page always shows user-facing version information and release notes. Admin users also see build time, commit SHA, local change status and up to eight actual commit subjects when Git history is available. Vercel commit SHA/message variables are supported as a fallback. Do not put secrets or registration details in commit messages: client assets include build metadata.

## 2. Create a separate Supabase project

In [Supabase](https://supabase.com/dashboard), create a Finance-only project under the organization’s account. Keep its database password in your password manager. Choose the project region and backup arrangement according to the organization’s requirements. This project must remain separate from the public website and CMS.

Open **SQL Editor** and run each file in `supabase/migrations/` in this exact order, stopping on any error:

1. `202611070001_schema.sql`
2. `202611070002_authorization.sql`
3. `202611070003_money.sql`
4. `202611070004_snapshot.sql`
5. `202611070005_commands.sql`
6. `202611070006_auth_storage.sql`
7. `202611080007_import_mappings.sql`
8. `202611080008_simplified_commands.sql`

These migrations are for a new project. For a database that already contains Finance tables, use the migration history and backup process described in [production setup](production-setup.md), rather than rerunning SQL blindly.

Next, in one SQL Editor execution, prepend the following settings to the full contents of `supabase/bootstrap-admin.sql`:

```sql
SET etcf.bootstrap_email = 'admin@edmontontamilcatholics.ca';
SET etcf.bootstrap_name = 'ETCF Finance Administrator';
-- Paste and execute the contents of supabase/bootstrap-admin.sql here.
```

You can replace the display name. The script authorizes the account; it does not create a Google login or send an invitation. The email must be a Google Workspace sign-in identity whose verified email is exactly the authorized address, rather than only a group mailbox or alias. The bootstrap refuses to run after an active Admin exists. After first login, use **Settings → Users & roles** to authorize and promote other ETCF accounts. At least one active Admin must remain. Personal Gmail and outside-domain addresses remain denied.

In **Authentication → Hooks**, configure **Before User Created** to call `public.finance_before_user_created`. Keep the migration-created trigger as well. In **Storage**, verify `finance-invoices` is **private** with its existing restricted policies. Do not enable public access.

Copy the project URL and **publishable** key from the project’s API settings for the Vercel variables below. A service-role or secret API key is not required.

## 3. Configure Google Workspace sign-in

In the organization-controlled [Google Cloud Console](https://console.cloud.google.com/), configure a Google OAuth **Web application** client for Finance. Use the organization’s internal audience where available.

- Authorized JavaScript origin: `https://finance.edmontontamilcatholics.ca`.
- Authorized redirect URI: copy the **Supabase callback URL** shown under Supabase **Authentication → Sign In / Providers → Google**. It normally ends with `/auth/v1/callback`; do not replace it with the Finance login page.
- Enter the Google client ID and secret in the Supabase Google provider settings. Keep the client secret out of browser variables and source control.
- Supabase **Authentication → URL Configuration → Site URL**: `https://finance.edmontontamilcatholics.ca`.
- Allowed application redirect URL: `https://finance.edmontontamilcatholics.ca/login`, matching the application’s `redirectTo`.

Use a separate test project and exact preview redirect URLs when testing previews. Avoid granting all preview deployments access to the production database. The application checks the verified email and active allowlist on top of OAuth; Google’s `hd` hint alone does not grant access.

See [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) and [Before User Created hooks](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook).

## 4. Enable private registration Sheet imports

Enable **Google Sheets API** in the organization’s Cloud project. Create a dedicated service account, create its JSON key and keep that key private. Share each intended registration spreadsheet with the service account’s `client_email` as **Viewer**. Do not publish the spreadsheet or make it public for this app.

Paste the complete JSON into Vercel’s server-only `GOOGLE_SERVICE_ACCOUNT_JSON` variable. Finance uses the Sheets read-only scope. CSV/XLSX imports work without this integration. A preview reads a current snapshot; it does not continuously sync. Preview and import again for new registrations, reviewing duplicate/changed responses.

No real registration link or source rows are included in this release or its training samples. Managers enter the relevant month’s link themselves. The December test snapshot was removed after the isolated test.

## 5. Create the Vercel project

In [Vercel](https://vercel.com/new), import the approved repository as a **new Finance project**, separate from the public website.

| Build setting | Value |
| --- | --- |
| Root directory | `etcf-finance` for the current multi-application folder structure; `.` if Finance becomes its own repository |
| Framework preset | Vite |
| Node.js version | 24.x |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Add these in **Project → Settings → Environment Variables**, scoped to the intended production environment, **before building**:

| Variable | Value / source |
| --- | --- |
| `VITE_APP_MODE` | `production` |
| `VITE_SUPABASE_URL` | Finance project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Finance publishable key or legacy anon key |
| `SUPABASE_URL` | Same project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Same public key |
| `APP_ORIGIN` | `https://finance.edmontontamilcatholics.ca` (no trailing slash) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Full private service-account JSON, server only |

The database password and Google OAuth client secret do not belong in the frontend. Never prefix credentials with `VITE_`. Vercel runs the functions in `api/`; plain `npm run dev` serves the frontend and fictional local demo only.

When you choose to publish, add `finance.edmontontamilcatholics.ca` under **Settings → Domains**, then create only the Finance DNS record Vercel displays. Follow the exact DNS target from the dashboard and wait for domain and HTTPS verification. Leave the public website’s root and `www` records alone.

The included `vercel.json` handles SPA routes and security headers. Its CSP allows the standard `*.supabase.co` domains; review it before using a custom Supabase hostname. See [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build) and [environment variables](https://vercel.com/docs/environment-variables).

## 6. Verify before inviting Finance users

For a local configuration check, copy `.env.example` to `.env.local`, set the production values privately, select Node 24 using `nvm use`, and run `npm run check:production`. `.env*` files are ignored except `.env.example`. This command checks configuration shape without printing secrets or contacting production. It intentionally reports missing services until you configure them. It does not prove service access.

Before entering real finances, complete the live acceptance gate in [production setup](production-setup.md):

- Sign in as the first Admin; confirm the verified email, then add designated Manager and Viewer test users.
- Verify outside-domain, unlisted and deactivated accounts are denied, including previously signed-in sessions.
- Confirm Viewer cannot modify via UI or direct calls; Manager cannot change roles or rates.
- Create the confirmed offering/intention rates and check the effective date before the first real Mass. Local demo rates are examples only; the December form’s intention price was not treated as approval for every rate.
- Import a private test Sheet, repeat the import, and verify duplicate handling and counts. Test CSV/XLSX fallback.
- On an actual iPhone and Android device, take a receipt photo, save once, reopen the expense, preview and download the original. HEIC requires conversion to JPG/PDF. Browser automation checks the camera input/upload flow, but cannot prove physical camera behavior.
- Review a known payment and expense, monthly and annual PDF/XLSX/CSV totals, fiscal-year boundaries and the last two years. The app assists tax preparation; it does not submit returns or issue official charitable tax receipts.
- Check signed receipt access and anonymous denial, two-session refresh, access revocation and restore a backup containing both database and original receipt objects.

## 7. Preserve records and approved reports

The ledger has no automatic two-year expiration. Closed/archived Masses remain available. Year-end reports can be regenerated from saved records; download and retain the approved final reports separately, since later corrections can change a regenerated report.

Do not set retention to only two years because the interface offers two prior years. CRA generally requires records for six years from the end of the relevant tax year, with exceptions and different requirements for particular records. Confirm ETCF’s obligations and record location with its tax preparer. See [CRA Keeping Records](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc188/keeping-records.html) and [registered-charity books and records](https://www.canada.ca/en/revenue-agency/services/charities-giving/charities/operating-a-registered-charity/books-records.html).

Set an organization-owned backup schedule, responsible maintainer and restore-test procedure. **Supabase database backups do not include Storage file objects**, so protect `finance-invoices` originals separately. Workbook receipt metadata is not a backup of the receipts. See [Supabase backup scope](https://supabase.com/docs/guides/platform/backups).
