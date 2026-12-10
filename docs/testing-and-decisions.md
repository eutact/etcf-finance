> Current workflow and assumptions: see [simplification-review.md](simplification-review.md). The original test/business-rule notes below describe the broader first implementation; advanced ledger functions remain, but common Mass-day and expense workflows have been simplified.

# Testing, business rules and review notes

## Scope

All work is inside `etcf-finance/`. The public Next.js website and Sanity CMS are separate projects and are not modified. The attachment is preserved in `requirements.md` as the implementation brief.

The local demo is complete enough for the requested end-to-end finance review. Real Supabase, Google OAuth, private Google Sheets and Vercel configuration remain a separate setup/acceptance step; no credentials have been requested or invented.

## Business rules used

- Currency is CAD; reporting and default dates use America/Edmonton.
- Amounts are integer cents. The calculator uses a bounded, exact rational parser and rounds only the final result to cents. JavaScript `eval` and floating-point arithmetic are not used for financial expression evaluation.
- The supplied example headers are represented by `public/samples/registrations-demo.csv`. No private registration export was available. All example identities, contact details and receipts are fictional.
- Adults plus children **above age five** count toward the per-person suggested Mass offering. Under-five counts are not inferred. An intention note does not automatically create a paid intention fee. Donations do not silently settle an unpaid Mass offering; the Mass Offering category does.
- Zero/partial/overridden offerings and corrections require explicit reasons. Waivers are recorded separately. Split payment amounts must equal the collection total. Retry IDs prevent duplicate submission of the same new collection after an ambiguous response.
- Each Mass copies the applicable rates when created. Later effective-dated schedule changes affect future snapshots, not historical periods. Sample rates are illustrative only.
- Dashboard and date-range financial totals use payment/expense dates. Mass-level reports include all records for that Mass, including advance payments; their date controls are hidden. Attendance/outstanding status uses the full family ledger. Detailed exports include parent Mass/registration records for cross-year transactions to preserve references.
- Cash reconciliation includes opening cash, cash collections and recorded cash expenses. Other methods compare collection receipts; they do not pretend to reconcile a bank account. Material differences require notes for each method, even when differences offset each other overall.
- Closing a reconciled period blocks ordinary changes. Reopening requires an Admin or an explicitly permitted Manager, with a reason. Prior reconciliations and changes remain in the audit trail. There is no accounting-system integration, tax-receipt issuance, payroll, banking connection or public giving portal.
- Imported source rows and audit entries are immutable. Corrections affect financial working records and append audit entries; they do not rewrite source evidence. Exact repeated source fingerprints are skipped on re-import; possible family duplicates are flagged for review.
- Viewer can review operational records and reports but cannot mutate finance data, read audit/raw import records or export detailed personal data. Authorized user administration and rates require Admin. Organization settings/currency/timezone are controlled.

## Automated verification

- Vitest covers exact arithmetic, invalid input and overflow, rates and snapshots, family balances, role boundaries, corrections/voiding, closed periods/reopening, final-Admin protection, reconciliation differences, import mapping/duplicates/raw source, formula-safe CSV/XLSX and detailed/summary export rules.
- Database tests apply **all six real migrations** to PGlite PostgreSQL with small stubs for Supabase's platform schemas. They execute the production RPC workflow, SQL calculator, RLS grants, Auth allowlist hook, import immutability, append-only audit, balanced payments and idempotent submission. They are not string assertions against SQL files.
- Playwright exercises Manager → create November Mass → import mapped sample → find family → calculate `5*15` → save $75 cash → add $25 e-Transfer → record $150 expense → upload/preview receipt → verify $100 revenue/$150 expense/−$50 net → PDF/XLSX/CSV exports → reconcile → close → verify Viewer restrictions → verify Admin user/rate screens.
- Core-route browser checks capture dashboard, Mass list/detail/import, finance desk, expense list/editor, invoice list, reports/year-end, users, rates, audit and settings. Responsive checks include 320, 390, 768, 820, 1024, 1440 and 1920 px, plus short phone landscape. Desktop accessibility scans use axe WCAG A/AA checks. Chromium, Firefox and WebKit are configured; Chrome tablet/phone profiles test touch-sized layouts.
- A separate production-build smoke check verifies demo role buttons are absent with missing credentials and access stays closed.

Screenshots and logs are generated under ignored `artifacts/`. Browser profiles are fresh and do not alter your review session. Automated accessibility and responsive checks supplement visual inspection; they do not certify every physical device or assistive technology.

## Operational limitations and next verification

- Local demo data is browser-local and can be cleared by the browser. It is not a backup or a multi-user production database. Local receipts are stored as ArrayBuffers for WebKit compatibility and reconstructed as private object URLs.
- Supabase RLS/RPC SQL is exercised locally, but live Google Workspace sign-in, Supabase Storage HTTP enforcement, Realtime and private Sheet reads require the configured services and test accounts in `production-setup.md`.
- Finance data is loaded as an authorized workspace snapshot. Large multi-year datasets should be profiled and moved to paginated server queries before exceeding this application's small-organization scope.
- PDF downloads use standard embedded report typography for English financial summaries. For Tamil or other complex scripts in user-entered text, use **Print / Save as PDF**, which uses browser/system font shaping. Review the intended committee report before circulation.
- Attachment validation checks file size/type/signature, safe names and a duplicate-content hash; this is not an antivirus service. Production receipt retention and malware scanning policy must be established by the organization if required.
- No live financial data has been copied to demo storage and no email has been sent. Resend is intentionally unconfigured.
