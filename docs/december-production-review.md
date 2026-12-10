# December review and production preparation

**9 December 2026 · version 0.2.0 · local review only**

Review at `http://127.0.0.1:5173/`. Choose a fictional Finance coordinator, Committee member or Administrator account. No commit, push, deployment, production database change, email or Google Sheet edit was performed.

## December source test

The supplied registration sheet was read through the connected Google Sheets service. A temporary snapshot of its 19 responses was tested through the app’s CSV import workflow in an isolated Playwright browser context. This exercised the same mapping, validation, preview and save path used after a private Sheet is read. It did **not** authenticate this app’s server service account against the live Sheet; that requires the production configuration.

- 19 responses previewed; 16 registrations imported; 3 rows excluded by validation/duplicate review.
- A $30.00 test e-Transfer was recorded and the Mass report matched $30.00.
- Re-importing the snapshot offered zero additional registrations, preventing duplicate retry imports.
- The original Google Sheet was not changed. The source link was never hardcoded into the application.
- Screenshots, traces and video were disabled for the real-source test. The isolated browser context was discarded and its temporary source file deleted. No real registration rows, contact details, addresses or children’s information were added to samples or regression fixtures.

The app remains a fictional local training demo. Its Google Sheets field starts empty. Managers can learn with **Use sample registrations** or the downloadable fictional CSV; they supply their own source when the production integration is configured. Imports read snapshots, rather than continuously synchronizing changes from the form.

## Changes for review

| Area | Result |
| --- | --- |
| Registration import | Nil/None/N/A counts normalize to zero. No/None and similar empty intention answers normalize to blank. Original responses remain unchanged in import audit data. Zero-attendee responses remain excluded. |
| Historical reporting | Annual selection always includes the current and previous two financial years, plus other years with saved data. Financial boundaries include leap years and transactions either side of a year boundary. |
| Annual exports | Calendar year and configured financial/tax reporting year are selectable. Monthly/custom/Mass reporting remains available. PDF, XLSX and CSV downloads are retained. |
| Mobile expenses | Existing Take Photo rear-camera input, file fallback, proof previews and one-save expense/proof flow verified on responsive layouts. Physical iPhone/Android camera tests remain part of live acceptance. |
| About | User-facing version, improvements and bug fixes; Admin developer details with build time and actual Git commit metadata when available. No fabricated commit history. |
| Contextual help | Page guides restored across the working layout; current Settings, payment, receipt and review routes supported. More field help and FAQs explain annual exports, retention, receipt status, version details and Sheet snapshots. |
| Favicon | Bundled original logo inside an SVG with a solid white background. Browser rendering checked for opaque white corners. |
| Production preparation | Domain/admin-specific setup guide, Node 24 pin, ignored local environment files and a production configuration check. Google Sheets readiness now says Configured instead of implying that a particular Sheet’s access was verified. |

There is no dedicated immutable archive of approved PDF/XLSX reports. The ledger retains historical years and generates reports on request. Download and retain the approved final reports separately, together with the original receipt files. Detailed workbooks include receipt metadata, not receipt binaries.

## Local verification

| Check | Result |
| --- | --- |
| TypeScript / production build | Passed with Node.js 24.14.0 |
| ESLint | Passed |
| Unit, domain, export, configuration, server and PostgreSQL tests | 93 passed across 7 suites; all eight migrations exercised by the database suite |
| Desktop/tablet/phone browser regression | 33 passed; 3 optional real-source checks skipped when no source snapshot is provided |
| Final desktop/phone workflow and release checks | 8 passed after dependency updates and About spacing improvements |
| Final calendar-year label and page-help checks | 2 passed on desktop and phone |
| Isolated real-source test | 1 passed, with real data removed afterward |
| Production access smoke | Passed: unconfigured sign-in stays closed, demo selectors absent and forged demo session ignored |
| Favicon rendering | Passed: all four corners opaque white |
| Dependency audit | Zero reported vulnerabilities after compatible updates |
| Production preflight | Correctly reports missing live configuration; synthetic complete configuration and secret-redaction tests pass |

The dependency audit originally found advisories in three indirect packages. Compatible updates changed only `cross-spawn` 7.0.6 → 7.1.2, `dompurify` 3.4.17 → 3.5.1 and `minimatch` 11.0.5 → 11.0.12. Financial and export regressions were checked afterward.

Browser artifacts under ignored `artifacts/december-review-e2e/` and `artifacts/december-final-e2e/` contain fictional data only. Automated accessibility checks supplement the responsive screenshots that were visually inspected; they do not certify every device or assistive technology.

## What remains before going live

Follow [production-launch.md](production-launch.md) for the exact Supabase, Google OAuth, private Sheets, Vercel, DNS and environment steps. The confirmed destination is `finance.edmontontamilcatholics.ca`; the first administrator is `admin@edmontontamilcatholics.ca`. January is the current financial-year default and Admin can change it in System settings.

You still need to create/configure the services, confirm the actual rate schedule, complete the live Auth/Storage/Sheets/multi-session acceptance checks, and establish backups of both database and receipt objects. No production connectivity or physical mobile-camera operation is claimed by the local checks.

At the original 9 December review, the supplied Finance folder had no `.git` metadata, so the About page reported unavailable source history. On 10 December the folder was connected to `eutact/etcf-finance` on `main`, and commit/push was approved. Builds from the connected repository include actual commit metadata.

## 10 December interface follow-up

The expense form’s More details disclosure now has a highlighted header, bold label, field preview and rotating arrow. Sidebar wording is Finance system. Typecheck, lint, keyboard controls, preserved field values and 320–1440 px layouts were checked locally before approval.
