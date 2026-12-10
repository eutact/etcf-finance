# Simplified monthly finance workflow — review notes

Review locally at **http://127.0.0.1:5173/**. Choose Finance coordinator, Administrator or Committee member. The data is fictional and stored only in this browser. No Git push, merge, deployment, production connection or publication is part of this work.

## What changed

The working surface now centres on four tasks: **Import Sheet → Find Family → Record Payment → Add Expense**.

| Keep | Simplify / merge |
| --- | --- |
| Exact cents-based calculator, balanced payments and audit records | A compact amount + method + Save Payment drawer replaces mandatory line-item entry |
| Existing Mass rate snapshots and permissions | Name, date and optional notes create a Mass; effective rates are selected automatically |
| CSV/XLSX/private Sheets adapters and immutable source rows | Recognized or saved Form columns go directly to preview; only changed, missing or ambiguous columns need matching |
| Expenses and private attachment storage | Photos/PDFs are selected and previewed before one Save Expense action |
| Optional split payments, corrections, close/reopen and historical records | Advanced controls sit inside optional disclosures instead of blocking monthly work |
| PDF, Excel, CSV, print and year-end exports | Basic monthly reporting needs only the month or Mass; further filters are optional |
| Closed allowlist authentication and Admin/Manager/Viewer enforcement | User management, rates, categories, system settings and audit history live under Settings |
| Contextual explanations and searchable FAQs | Help wording follows the new workflow; there is no guidance panel in front of every working screen |

Main navigation is now **Dashboard, Monthly Masses, Expenses, Reports, Settings**. Help remains available in the header/sidebar footer. Standalone Collections, Attendees, Invoices, Reconciliation and Year-end navigation items have been removed. Old collection/attendee/invoice URLs redirect into the related current screens. Underlying data has not been deleted.

The dashboard opens on the current month with Collection, Expenses, Net and Families Paid; Cash/e-Transfer/Other, recent expenses and previous months follow. The old chart-heavy overview and unused chart dependency were removed.

## Monthly Mass workflow

1. Add Monthly Mass: name, date, optional notes.
2. Import Sheet: paste the private Sheet URL, upload CSV/XLSX or try the fictional local sample.
3. Preview the families; choose **Import N Families**.
4. The Mass opens directly to its searchable family list. Families and Expenses are the two working tabs.

Saved mappings are keyed by the exact heading structure. The local demo remembers them in IndexedDB. Production has an authenticated organization-wide mapping store; Manager/Admin only. A failed mapping-preference save does not pretend the family import failed or encourage duplicate imports.

## Payment workflow

Select a family, type an amount or expression such as `5*15`, choose Cash/e-Transfer/Cheque/Other and **Save Payment**. Notes are optional. The amount is recorded once, totals/status update, and focus returns to the search field. The actual arithmetic expression is retained where it represents the offering line.

The preserved Mass rate supplies a suggestion with a **Use amount** button. An imported intention may offer an optional **Add amount** action; it never silently charges a fee. Actual amounts remain under the collector's control. Paid / Not Paid / Partial are the normal family statuses. Historical waivers are displayed as Paid while their underlying history remains intact.

Add Walk-In Family asks for name, optional email/phone, adult and eligible-child counts and optional intention. Saving it immediately opens the payment drawer. Split methods, additional categories and payment corrections/voids remain under optional detailed controls. Normal payments do not require notes or separate transaction/line-item screens.

## Expense and proof workflow

Enter vendor, amount, date (today by default), category, description and optional related Mass. Choose **Take Photo** or **Upload from Device**. Review the selected photos/file tiles, add another page or remove an unwanted file, then **Save Expense**.

- Camera input uses `accept="image/*"` with `capture="environment"` to prefer the rear camera where the browser/device supports it. Desktop and unsupported devices can use the file chooser.
- Upload from Device remains available, supports multiple files, and does not require camera access.
- Supported proof: JPG/JPEG, PNG, WebP and PDF, 10 MB per file, up to 10 files / 50 MB combined. HEIC conversion is intentionally not added; the UI asks users to convert to JPG/PDF instead.
- Production uploads go to the existing **private** `finance-invoices` bucket. Paths and metadata are stored in PostgreSQL; image Base64 is not stored there.
- Saving the expense and its attachment metadata is atomic. Failed uploads do not create an expense. A stable expense ID and stable uploaded-file references prevent duplicate expenses/proof on retry. Unlinked abandoned uploads can be cleaned up; linked evidence is protected.
- Payment method, included tax, invoice number, expense status and private notes remain under More details. The default method for a new expense is Other rather than assuming it was cash. Enter Cash there if you use the optional physical cash review.

## Reports and settings

Reports default to a simple month or the selected Mass. The committee summary includes totals, payment methods, expense categories and family attendance/payment counts. PDF, Excel, CSV and print remain available. Year-end includes a twelve-month breakdown and authorized detailed records.

Settings → Rates exposes two suggested amounts and one effective date. Earlier active ranges end automatically when required; historical Mass snapshots are unchanged. Full schedules and other unit bases remain advanced. Audit history and authorized accounts stay out of the normal collection flow.

## Files and screens changed

- Dashboard, monthly Mass list/create/detail, import preview/mapping, family list and payment drawer.
- Expense list/editor, camera/upload previews, private receipt display.
- Monthly/print/year-end reports, settings home, rates, categories, users/audit routing and help content.
- `QuickPaymentPanel.tsx` and `ReceiptPicker.tsx` provide the new primary components.
- `src/domain/import-mappings.ts` and repository adapters share the mapping contract.
- Migrations `202611080007_import_mappings.sql` and `202611080008_simplified_commands.sql` prepare persisted mappings, atomic expense/proof saves and effective rate changes. They are tested locally, not applied to a live Supabase project.

## Assumptions and remaining live setup

- The existing bundled Form sample supplies the known headings; no new private registration spreadsheet was attached. Demo records remain fictional.
- The existing above-age-five child field remains the eligible child count for the suggested per-person offering.
- A Mass inherits the previous location internally, or the organization name when none exists; location setup is not required in the normal create flow. Opening cash defaults to zero.
- Dashboard/Mass figures follow the Mass's linked activity, including advance payments. General date-range reports follow collection/expense dates; their date range remains explicit.
- Camera hardware/permissions cannot be verified by a headless browser. Native chooser wiring, rear-camera preference, file fallback, thumbnails, removal, upload and private preview are covered by browser tests. Physical device checks should be included in live acceptance.
- Private Google Sheets, Google Workspace OAuth and real Supabase Storage still require the already documented configuration. No production credentials or services were connected.

Read [production-setup.md](production-setup.md) before any future deployment. All eight migrations must be present for the revised production adapter. Apply only after review and approval; do not use the old production command function with the new attachment payload.

## Completed validation

- **76 automated tests passed** across four suites, including all eight real SQL migrations, role/RLS enforcement, preserved historical rates, remembered mappings, atomic expense/proof metadata, retries and year-end breakdowns.
- **40 cross-browser regression checks passed** across Chrome desktop/tablet/phone, Firefox and WebKit (`artifacts/simplify-regression-e2e.log`).
- **10 additional month/report/rate checks passed** on the same profiles (`artifacts/simplify-month-rate-e2e.log`).
- **4 final desktop/phone visual and expense/report workflow checks passed** after report refinements (`artifacts/simplify-final-e2e.log`).
- Strict TypeScript, ESLint and production build passed. Dependency audit reports **0 known vulnerabilities**.
- The production build still rejects demo role selection and a forged local demo session when production services are unconfigured (`artifacts/simplify-production-smoke.log`).
- Accessibility scans found no WCAG A/AA violations on the scanned 19 core routes and FAQ screen. Dashboard, Mass cards/detail, import, quick payment, camera/upload/preview, report and phone layouts were rendered and visually reviewed.

The primary acceptance flow recorded $75 cash and $25 e-Transfer, saved a $150 expense with photo/PDF proof in one action, and verified **$100 collection / $150 expenses / −$50 net** before report export. Walk-in payment, cross-month mapping reuse, changed-header review, Viewer restrictions and one-step effective rates also passed.

The development server remains running for review. **Ready for your review. No changes have been pushed.**
