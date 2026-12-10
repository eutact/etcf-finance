# CODEX MASTER PROMPT
## Edmonton Tamil Catholic Family — Internal Finance Management System

You are acting as the senior product engineer, UX designer, database architect, security engineer, and QA engineer responsible for building a production-quality internal finance management application for:

**Edmonton Tamil Catholic Family (ETCF)**  
Website/domain: `edmontontamilcatholics.ca`

This is a nonprofit Catholic Tamil community organization in Edmonton, Alberta, Canada.

The application will be used internally by ETCF administrators, finance coordinators, committee members, and authorized viewers to manage:

- Monthly Tamil Mass collections
- Mass offerings
- Mass intentions
- Donations and other collections
- Attendee/payment reconciliation
- Monthly financial reports
- Expenses
- Purchase invoices and receipts
- Historical financial records
- Year-end exports
- Financial dashboards
- Audit history

This is an INTERNAL system. Security, simplicity, reliability, traceability, and ease of use during busy Mass-day collection periods are more important than unnecessary complexity.

---

# 1. FIRST — INSPECT THE EXISTING PROJECT

Before writing code, inspect the available project/repository carefully.

There should be an ETCF project/folder such as:

`/etcf`

or equivalent.

Inspect this project for:

- ETCF logo
- Brand assets
- Existing ETCF website
- Existing typography
- Color palette
- CSS/Tailwind conventions
- Existing icons
- Existing responsive design language
- Any Google Form sample data
- Any spreadsheet/CSV/XLSX sample
- The monthly Mass registration structure
- Existing relevant utilities/configuration

There may also be a sample Google Form response sheet containing fields similar to:

- Timestamp
- Email Address
- Name and Contact Number
- Number of Adults
- Number of kids above age 5
- Are you interested in doing Bible readings/prayers?
- Please provide Mass intentions if any

Study the real sample instead of assuming exact column names.

Use ETCF branding as the visual foundation, but create a much more premium dashboard experience than the public website.

Do NOT modify or break the current ETCF public website.

Create the finance application in an appropriate isolated application directory/package.

If this is currently one repository, choose an architecture that allows the public ETCF website and finance system to remain independently deployable.

---

# 2. PROJECT GOAL

Build a premium internal finance dashboard tentatively named:

**ETCF Finance**

Possible header presentation:

ETCF  
Finance Management

Do not overbrand or make it look commercial.

It should feel:

- Modern
- Premium
- Trustworthy
- Catholic nonprofit appropriate
- Professional
- Calm
- Financially credible
- Easy for non-technical volunteers
- Desktop-first but fully responsive
- Extremely efficient at a finance desk during Mass

Avoid:

- Gradients
- Excessive glassmorphism
- Neon effects
- Startup-style gimmicks
- Excessive animations
- Tiny typography
- Overloaded screens
- Huge rounded cards everywhere
- Unnecessary modal windows
- Excessive horizontal scrolling

Use subtle motion only where it improves UX.

---

# 3. PREFERRED TECHNOLOGY STACK

Use:

## Frontend

- Vite
- React
- TypeScript
- Tailwind CSS
- React Router
- TanStack Query
- React Hook Form
- Zod
- Lucide icons

Choose other libraries carefully where necessary.

For charts, use a modern React charting library such as:

- Recharts

For tables, strongly consider:

- TanStack Table

For dates:

- date-fns

For Excel generation/import:

- SheetJS/xlsx or another reputable maintained library

For PDF reports:

Use an appropriate professional solution that can produce clean printable reports.

Do NOT simply screenshot the browser interface and call that the final report architecture.

Create dedicated print/report layouts.

---

# 4. BACKEND / PRODUCTION ARCHITECTURE

Production architecture will eventually be:

- Vercel
- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Vercel Functions / secure server-side API where necessary
- Google Sheets API
- Optional Resend later

IMPORTANT:

Supabase, Vercel, Google Service Account, and Resend credentials WILL NOT be provided during the initial build.

Therefore build the application in two modes.

## MODE A — LOCAL DEMO MODE

The application must be fully usable locally without external credentials.

Implement a clean data-access abstraction.

Use seeded realistic ETCF sample data and local persistence such as localStorage/IndexedDB or an equivalent development repository.

The local system must demonstrate:

- login role selection
- dashboard
- monthly Mass creation
- attendee imports
- collections
- calculator
- expenses
- invoices
- reports
- exports
- settings
- audit log
- role behaviour

Do NOT tightly couple components to localStorage.

Use repository/service abstractions so Supabase can replace the development repository later.

Example concept:

`repositories/financeRepository`

with:

- DemoFinanceRepository
- SupabaseFinanceRepository

Do the same where appropriate for:

- Auth
- Storage
- Sheet importing
- User administration

## MODE B — PRODUCTION

Prepare all code, schema, migrations and adapters needed for Supabase.

Production configuration will be added later via environment variables.

Never expose service-role keys or Google credentials to the browser.

---

# 5. AUTHENTICATION — CLOSED SYSTEM

This application must NOT have public registration.

Production authentication should use Supabase Auth.

Prefer Google Workspace authentication because ETCF uses Google Workspace.

Only email addresses ending exactly with:

`@edmontontamilcatholics.ca`

may be authorized.

However, DOMAIN MATCH ALONE IS NOT SUFFICIENT.

Create an internal authorized-users/allowlist system.

A person must satisfy BOTH:

1. Email belongs to `edmontontamilcatholics.ca`
2. Email has been explicitly activated/authorized in ETCF Finance

Unauthorized users should see a professional access-denied page.

Never trust the frontend alone for authorization.

Implement proper database authorization/RLS architecture.

---

# 6. USER ROLES

Implement three primary roles:

## ADMIN

Full access.

Can:

- View everything
- Add/edit/archive Masses
- Import registrations
- Add/edit/delete financial transactions
- Manage expenses
- Manage invoices
- Manage pricing/rates
- Reconcile periods
- Reopen closed periods
- Export reports
- Manage users
- Assign roles
- View audit history
- Change application settings

## MANAGER

Designed primarily for Treasurer/Finance Coordinator.

Can:

- View dashboard
- Create monthly Mass periods
- Import registration sheets
- Add payments
- Edit payments
- Manage attendee financial records
- Create expenses
- Upload receipts/invoices
- Generate reports
- Export permitted financial records
- Close/reconcile monthly Masses

Cannot:

- Change administrator accounts
- Promote themselves
- Modify system-level security
- Delete audit logs

## VIEWER

Read-only committee/auditor access.

Can:

- View dashboard
- View monthly Mass reports
- View attendees
- View collections
- View expenses
- View invoices
- View reports
- Export authorized reports

Cannot create/update/delete financial data.

Every role must be enforced at both UI and backend/database levels.

---

# 7. APPLICATION NAVIGATION

Create a professional sidebar/navigation structure.

Suggested structure:

### Overview
- Dashboard

### Mass Finance
- Monthly Masses
- Collections
- Attendees

### Expenses
- Expenses
- Invoices & Receipts

### Reporting
- Reports
- Year-End

### Administration
- Users
- Rates & Categories
- Audit Log
- Settings

Collapse administration appropriately for users without permission.

Create a responsive mobile/tablet navigation.

---

# 8. DASHBOARD

The Dashboard should immediately answer:

- How much money did ETCF collect this month?
- How much was collected last month?
- How much was spent?
- What is the current net amount?
- What payment methods were used?
- How many families/attendees participated?
- Are there unpaid/partially paid records?
- Are there unreconciled transactions?
- What were recent expenses?
- What upcoming/recent Mass periods exist?

Provide a period selector:

- Current month
- Previous month
- Quarter
- Current year
- Custom range

Primary KPI cards:

- Total Collections
- Total Expenses
- Net Balance
- Registered Families
- Registered Attendees
- Paid
- Partially Paid
- Unpaid
- Mass Intentions
- Donations

Visualizations:

### Revenue vs Expense
Monthly chart.

### Collections by Payment Method
For example:

- Cash
- Interac e-Transfer
- Cheque
- Card
- Other

### Revenue by Category

Examples:

- Mass Offering
- Mass Intention
- Donation
- Special Collection
- Event Contribution
- Other

### Monthly Trend

Show previous months so committee members can understand financial progression.

### Expense Categories

Examples:

- Church/Parish
- Food
- Liturgical
- Event
- Equipment
- Printing
- Music
- Administration
- Charity
- Other

The dashboard must not become cluttered.

Prioritize the most useful information.

---

# 9. MONTHLY MASS CONCEPT

Do NOT treat imported sheets as isolated spreadsheets.

Create a first-class database entity:

`Mass Period`

A Mass Period might contain:

- ID
- Title
- Date
- Month
- Year
- Location
- Status
- Imported source
- Import timestamp
- Created by
- Created timestamp
- Notes
- Active pricing schedule
- Opening cash if needed
- Reconciliation status
- Closed timestamp
- Closed by

Statuses:

- Draft
- Open
- Reconciliation
- Closed
- Archived

Example title:

`November 2026 Tamil Mass`

---

# 10. GOOGLE SHEET IMPORT WORKFLOW

This is a critical feature.

Inside a monthly Mass record, create:

**Import Registrations**

Allow:

### Option A
Paste a Google Sheets URL.

### Option B
Upload CSV.

### Option C
Upload XLSX.

The Google Sheets production integration should eventually work through a secure server-side Google Sheets API integration.

Never require the finance coordinator to make sensitive registration sheets publicly accessible.

For Google Sheets production mode:

- Parse spreadsheet ID safely
- Validate the supplied URL
- Server-side fetch only
- Restrict arbitrary external fetching
- Use configured Google service account
- Return sanitized records

---

# 11. IMPORT PREVIEW AND COLUMN MAPPING

Never immediately write imported rows to the database.

Use an import workflow:

Step 1:
Select/paste source.

Step 2:
Read data.

Step 3:
Automatically identify likely columns.

Step 4:
Show mapping.

Example:

Source Column → ETCF Field

`Name and Contact Number`
→ Family/Registrant Name

`Email Address`
→ Email

`Number of Adults`
→ Adults

`Number of kids above age 5`
→ Children Above 5

`Please provide Mass intentions if any`
→ Mass Intention

Step 5:
Preview records.

Step 6:
Identify possible duplicates.

Step 7:
Confirm import.

Step 8:
Show summary.

Example:

Imported: 64  
Skipped: 2  
Possible duplicates: 3  
Needs Review: 1

Keep the source value available for audit/reference.

---

# 12. ATTENDEE / REGISTRATION RECORD

Create a useful registration record with fields including:

- Registrant/family name
- Email
- Phone
- Adults
- Children above age 5
- Total count
- Reading/prayer interest
- Mass intention
- Imported timestamp
- Source row/source reference
- Notes
- Financial status
- Collection total

Do not assume phone will always be clean because the current Google Form appears to sometimes combine name and contact number.

Create tolerant import logic.

Allow finance personnel to manually fix imported records without modifying the original raw-import snapshot.

---

# 13. FINANCE-DESK COLLECTION EXPERIENCE

THIS IS ONE OF THE MOST IMPORTANT SCREENS.

The finance volunteer may be sitting at a table while families arrive.

Create an extremely fast searchable interface.

Search by:

- Name
- Email
- Phone

Search should be forgiving and fast.

Each attendee/family row should clearly display:

- Name
- Email / phone
- Adults
- Kids >5
- Total people
- Mass intention indicator
- Expected/suggested amount where applicable
- Amount received
- Payment status
- Payment method

Clicking the row should open an efficient payment panel.

Avoid deep navigation.

---

# 14. BUILT-IN CALCULATOR

Create calculator functionality directly in monetary inputs.

Example:

Finance person types:

`5*15`

The application displays/evaluates:

`$75.00`

Other supported expressions:

`2*15+10`

`4 * 20`

`100-15`

`(3*15)+25`

Support:

- +
- -
- *
- /
- parentheses
- decimals

DO NOT USE JAVASCRIPT `eval()`.

Implement or use a safe mathematical-expression parser.

Store:

- Original expression where useful
- Final calculated decimal amount

All monetary values must ultimately be stored as exact currency values.

Avoid floating-point accounting errors.

Use integer cents in application logic or PostgreSQL NUMERIC/DECIMAL appropriately.

---

# 15. PRICING / RATE MANAGEMENT

ETCF may change collection rates approximately every six months.

NEVER hardcode the price into transaction logic.

Create:

**Rates & Categories**

Rate schedules should support effective dates.

Example:

### Rate Schedule
January 1, 2027 – June 30, 2027

Mass Offering:
$15

Mass Intention:
$20

Other configurable categories/rates.

Then:

July 1, 2027 onward

Mass Offering:
$20

etc.

When a Mass Period is created, associate/snapshot the applicable rate schedule.

Historical reports MUST NOT change when future pricing changes.

Allow:

- Effective from
- Effective to
- Category
- Rate
- Unit basis
- Active/inactive
- Notes

Possible unit basis:

- Per Person
- Per Family
- Flat Rate
- User Entered

The finance coordinator should still be able to manually override a suggested amount with permission.

Record overrides in audit history.

---

# 16. TRANSACTION / COLLECTION MODEL

Do not simply store one arbitrary payment column on the attendee.

Create proper financial transaction records.

A registration may have one or multiple financial line items.

Example:

Shirley Durai Family

Mass Offering:
5 × $15 = $75

Mass Intention:
$20

Donation:
$25

TOTAL:
$120

Payment:

Cash: $100  
e-Transfer: $20

Support split payments if practical.

Collection categories:

- Mass Offering
- Mass Intention
- Donation
- Special Collection
- Event Contribution
- Other

Payment methods:

- Cash
- Interac e-Transfer
- Cheque
- Card
- Other

Transaction fields:

- Transaction number
- Mass period
- Registration/person
- Category
- Quantity
- Unit price
- Calculation/expression
- Amount
- Payment method
- Payment reference
- Transaction date/time
- Notes
- Created by
- Updated by
- Created/updated timestamp

Statuses:

- Unpaid
- Partial
- Paid
- Waived
- Refunded if needed

---

# 17. QUICK PAYMENT UX

Optimize the flow heavily.

Example:

Search:
`Shirley`

Result:

Shirley Durai  
2 Adults · 2 Kids · 4 People

Mass Intention: Yes

Amount:

`[ 4 * 15 ]`

Calculated:

**$60.00**

Category:
Mass Offering

Payment:
Cash

Button:

**Record $60 Payment**

After saving:

- Immediate success feedback
- Update row without full-page reload
- Preserve search focus
- Allow next person immediately

Keyboard usability is important.

Make this screen extremely fast.

---

# 18. MONTHLY MASS FINANCIAL SUMMARY

Each Mass Period should have its own dashboard.

Display:

- Total registrations
- Total adults
- Total children
- Total people
- Mass intentions
- Total expected/suggested collections
- Total collected
- Outstanding
- Total expenses allocated to this Mass
- Net result

Breakdown:

### Revenue Category
Mass Offering  
Mass Intentions  
Donations  
Other

### Payment Method
Cash  
e-Transfer  
Cheque  
Card  
Other

### Collection Status
Paid  
Partial  
Unpaid  
Waived

Include reconciliation tools.

---

# 19. MONTH-END RECONCILIATION

Create a reconciliation workflow.

For example:

SYSTEM TOTAL

Cash: $1,240  
e-Transfer: $850  
Other: $100

Total: $2,190

Allow finance user to enter physically verified totals:

Counted Cash:
`$____`

Verified e-Transfer:
`$____`

Show difference:

Expected Cash: $1,240  
Counted Cash: $1,230  
Difference: -$10

Require notes when a material difference exists.

Allow Manager/Admin to:

**Close Month**

Closing should freeze normal editing.

Only Admin or explicitly authorized Manager can reopen it.

Reopening must create an audit entry.

---

# 20. EXPENSE MANAGEMENT

Create a full Expenses module.

Fields:

- Expense ID/reference
- Date
- Vendor
- Description
- Category
- Amount
- Payment method
- Mass/Event association if applicable
- Receipt/invoice number
- Tax if recorded
- Notes
- Entered by
- Approval/review status if useful
- Attachment

Statuses could include:

- Draft
- Recorded
- Reimbursed
- Void

Avoid unnecessary enterprise accounting complexity.

---

# 21. INVOICE & RECEIPT MANAGEMENT

Create:

**Invoices & Receipts**

Allow:

- PDF
- PNG
- JPG
- JPEG
- WebP if appropriate

The production system should store these in a PRIVATE Supabase Storage bucket.

Never use a public bucket for financial documents.

Suggested folder model:

`invoices/YYYY/MM/...`

or appropriate organization.

Each file should be linked to an Expense record where possible.

Display:

- Vendor
- Date
- Amount
- Expense category
- Description
- Uploaded by
- Attachment preview/download

Support searching and filtering.

Potential duplicate receipt warnings are desirable.

Do NOT attempt complicated AI/OCR during the initial release unless architecture makes it trivial.

Manual accuracy matters more.

---

# 22. REPORTING MODULE

Build a professional reporting center.

Report types:

## Monthly Finance Report

Includes:

- Period
- Collections
- Expenses
- Net
- Revenue category breakdown
- Payment method breakdown
- Attendee summary
- Outstanding payments
- Expense summary
- Reconciliation result
- Notes

## Mass-Level Report

For one Mass.

## Expense Report

Filter by:

- Date range
- Category
- Vendor
- Mass
- Payment method

## Collection Report

Filter by:

- Date
- Mass
- Category
- Payment status
- Payment method

## Year-End Summary

Include:

- Total annual revenue
- Total annual expenses
- Net
- Monthly trend
- Category totals
- Payment method totals
- Expense categories
- Number of Masses
- Registration/attendance totals
- Donations/other collections

---

# 23. REPORT EXPORT

Support professional export formats where reasonably possible:

### PDF

A clean committee-ready report.

Use:

- ETCF logo
- ETCF branding
- Report title
- Period
- Generated date
- Financial tables
- Appropriate charts
- Page numbers
- Footer

Do not make the PDF look like a browser screenshot.

### Excel/XLSX

Export structured sheets.

For example a Year-End workbook could contain:

- Summary
- Collections
- Expenses
- Masses
- Registrations
- Payment Methods
- Categories

### CSV

For raw data portability.

### Print

Create optimized print CSS/layout.

If practical, support exporting dashboard visual summaries as PDF.

---

# 24. YEAR-END DATA DUMP

Provide an administrator/manager action:

**Export Financial Year**

User chooses year.

Generate a complete structured export.

At minimum include:

- Monthly Mass records
- Registrations
- Collections
- Collection line items
- Expenses
- Invoice metadata
- Rates used
- Reconciliation summaries

Prefer XLSX + CSV options.

Make exports understandable even if ETCF stops using this application years later.

Use human-readable column names.

---

# 25. AUDIT LOG

Because this handles nonprofit finances, build auditability from the beginning.

Track important actions including:

- User login where practical
- Mass created
- Import executed
- Registration manually edited
- Payment created
- Payment changed
- Payment deleted/voided
- Expense created
- Expense changed
- Expense deleted/voided
- Rate changed
- Month closed
- Month reopened
- User role changed
- Export generated

Audit entry:

- Timestamp
- User
- Action
- Entity type
- Entity ID
- Before
- After
- Reason/notes where relevant

Audit logs must not be editable by normal users.

Prefer soft deletion/voiding of financial transactions rather than silently destroying financial history.

---

# 26. DATABASE DESIGN

Create a thoughtful normalized PostgreSQL schema.

Likely entities include:

- profiles
- authorized_users
- user_roles
- role_permissions if needed
- mass_periods
- registrations
- import_batches
- import_rows/raw_imports
- rate_schedules
- rates
- revenue_categories
- collection_transactions
- collection_line_items
- payment_records
- expense_categories
- expenses
- invoice_attachments
- reconciliations
- audit_logs
- application_settings

Exact naming may vary.

Use:

- UUID primary keys where appropriate
- created_at
- updated_at
- created_by
- updated_by
- foreign keys
- useful indexes
- uniqueness constraints
- check constraints

Use UTC timestamps internally and display Edmonton/Alberta local time appropriately.

Use Canadian currency:

CAD

Use proper decimal monetary storage.

---

# 27. SUPABASE MIGRATIONS

Even though Supabase credentials are not initially available, prepare production-ready migrations.

Create a `/supabase` structure where appropriate containing:

- migrations
- seed/demo references if appropriate
- RLS definitions
- authorization functions
- useful views/functions

Enable RLS on every exposed sensitive table.

Do NOT create permissive policies such as:

`authenticated users can do everything`

Implement role-aware policies.

Never store authorization roles in user-editable metadata.

Prepare the project for secure custom claims / app metadata or equivalent Supabase RBAC architecture.

---

# 28. STORAGE SECURITY

Production invoice files are confidential internal files.

Use PRIVATE Supabase Storage.

Create appropriate RLS.

Viewer:
read if authorized.

Manager:
read/upload according to permissions.

Admin:
full authorized management.

Do not expose permanent public URLs.

---

# 29. GOOGLE SHEETS SECURITY

Production architecture should include a secure backend/serverless function.

Example conceptual endpoint:

`POST /api/import/google-sheet`

Input:

- Google Sheet URL
- optional sheet/tab

Server:

1. Authenticate ETCF Finance user
2. Check permission
3. Validate Google URL
4. Extract spreadsheet ID safely
5. Access Sheet through configured service account
6. Read rows
7. Return normalized preview
8. Do NOT expose service account credentials
9. Do NOT fetch arbitrary URLs

Actual import commit should then store:

- import batch
- raw values
- normalized records
- source metadata

---

# 30. SEARCH & FILTERING

Create robust filters throughout the app.

Masses:

- Month
- Year
- Status

Attendees:

- Name
- Email
- Phone
- Payment status

Collections:

- Mass
- Category
- Payment method
- Status
- Date range

Expenses:

- Vendor
- Category
- Mass
- Date range

Invoices:

- Vendor
- Date
- Category
- Amount

Use debounced search where appropriate.

Provide clear empty states.

---

# 31. DESIGN SYSTEM

Derive branding from existing ETCF files.

Create centralized design tokens.

Include:

- Primary brand
- Secondary brand
- Neutral palette
- Success
- Warning
- Error
- Information
- Borders
- Surface colours
- Typography
- Radius
- Shadows
- Spacing

No gradients unless an existing ETCF asset absolutely requires one.

Avoid turning every element into a pill.

Use visual hierarchy appropriate for financial applications.

Tables should be excellent.

Numbers should align well.

Use tabular numerals for finance where appropriate.

Make CAD values instantly readable.

---

# 32. DASHBOARD VISUAL QUALITY

Aim visually for the polish of modern professional systems such as:

- Stripe Dashboard
- Linear
- modern banking/admin software

But do NOT clone them.

Maintain ETCF identity.

The application should feel custom-built for ETCF.

Use generous spacing, excellent typography, strong information hierarchy, and subtle borders/shadows.

---

# 33. RESPONSIVE BEHAVIOUR

Primary usage will likely be laptop/desktop.

Still support:

- Desktop
- Laptop
- Tablet
- Mobile

Finance collection should work especially well on:

- laptop
- iPad/tablet

Do not simply squeeze desktop tables onto phones.

Use responsive record cards/drawers where necessary.

---

# 34. ACCESSIBILITY

Target sensible WCAG AA behaviour.

Include:

- keyboard navigation
- visible focus states
- semantic labels
- proper contrast
- form errors
- screen-reader-friendly interactive elements
- accessible charts where possible

Do not depend on colour alone to indicate payment status.

---

# 35. VALIDATION

Use Zod schemas.

Validate:

- monetary values
- email
- phone where possible
- dates
- counts
- uploaded files
- Google URLs
- mathematical expressions
- duplicate import situations

Never trust imported spreadsheet data.

---

# 36. ERROR HANDLING

Create helpful human-readable errors.

Bad:

`Error 500`

Better:

`We couldn't read this Google Sheet. Make sure the sheet has been shared with the ETCF Finance service account and try again.`

For demo mode, explain when integrations require production configuration.

---

# 37. DEMO DATA

Create realistic but fictional demo records.

Do NOT expose real personal information unnecessarily in committed source files.

Use fictional ETCF families and sample financial data.

Create multiple months so charts are meaningful.

Example periods:

- August 2026
- September 2026
- October 2026
- November 2026

Include:

- paid
- partial
- unpaid
- cash
- e-transfer
- expenses
- intentions
- donations

The provided real sample file may be used locally for importer development but avoid committing sensitive real data to Git unless already intentionally tracked.

---

# 38. SETTINGS

Create useful settings.

### Organization

- Organization Name
- Logo
- Default currency
- Timezone

Defaults:

Organization:
Edmonton Tamil Catholic Family

Currency:
CAD

Timezone:
America/Edmonton

### Finance

- Fiscal/calendar year preference
- Active rate schedule
- Default collection category

### Integrations

Show configuration status:

Supabase
Not Configured / Connected

Google Sheets
Not Configured / Connected

Resend
Not Configured / Connected

Do not require these integrations for local demo mode.

---

# 39. USERS ADMINISTRATION

Admin page should display:

- Name
- Email
- Role
- Status
- Last activity/login where available

Actions:

- Authorize user
- Deactivate user
- Change role

Never allow accidental removal of the final Admin.

Do not create open registration.

---

# 40. SECURITY REQUIREMENTS

Treat this as financial software.

Implement:

- RLS architecture
- role checks
- server-side authorization
- secure file storage
- validation
- no secrets in browser
- no service role key in Vite environment
- no Google credentials in Vite environment
- no arbitrary URL fetching
- protection against spreadsheet formula injection during exports
- safe file names
- file type/size validation
- safe mathematical parsing
- XSS prevention
- strong database constraints
- audit records
- least privilege

Important:

Variables prefixed with `VITE_` are delivered to the browser.

NEVER place sensitive credentials in them.

Only public Supabase browser configuration may be exposed as appropriate.

Secrets must remain server-side.

---

# 41. REPORT FORMULA-INJECTION PROTECTION

When exporting user/imported content to CSV/XLSX, protect against spreadsheet formula injection.

Values beginning with suspicious formula operators such as:

`=`
`+`
`-`
`@`

must be handled safely according to appropriate export conventions.

Do not corrupt legitimate monetary numeric cells.

---

# 42. DATA INTEGRITY

Financial records should favor:

- void
- refund
- correction transaction
- audit record

over destructive deletion.

Closed monthly periods should become mostly immutable.

If reopened:

- permission required
- reason required
- audit record required

---

# 43. OPTIONAL QUALITY-OF-LIFE FEATURES

Implement if they improve the workflow without bloating the product:

### Recent Families
Quick access to recently processed registrants.

### Keyboard Shortcuts

For example:

`/` → search attendee

### Notes

Private financial notes for authorized users.

### Duplicate Detection

Detect likely repeated Google Form submissions based on combinations such as:

- email
- name
- timestamp
- mass period

Do NOT automatically delete a potential duplicate.

Flag for review.

### Global Search

Search across:

- attendees
- Mass periods
- expenses
- invoices

---

# 44. WHAT NOT TO BUILD YET

Do not unnecessarily add:

- payroll
- bank account API syncing
- bookkeeping integrations
- CRA tax filing
- donation tax receipt issuance
- AI chatbot
- OCR dependency
- complex approval chains
- double-entry general ledger
- QuickBooks replacement functionality

Build a focused ETCF finance operations system.

Architecture should allow future expansion.

---

# 45. ROUTES / SCREENS

A possible route structure:

`/login`

`/dashboard`

`/masses`

`/masses/:massId`

`/masses/:massId/registrations`

`/masses/:massId/collections`

`/masses/:massId/reconciliation`

`/collections`

`/attendees`

`/expenses`

`/expenses/new`

`/expenses/:expenseId`

`/invoices`

`/reports`

`/reports/monthly`

`/reports/year-end`

`/admin/users`

`/admin/rates`

`/admin/audit`

`/settings`

Adapt if better architecture exists.

---

# 46. MASS DETAIL UX

A Mass detail page should have a strong header:

November 2026 Tamil Mass

Saturday, November XX, 2026

Status: Open

Actions:

Import Registrations  
Record Collection  
Reconcile  
Generate Report

Tabs:

Overview  
Registrations  
Collections  
Expenses  
Reconciliation

Use sensible responsive navigation.

---

# 47. COLLECTION TABLE EXAMPLE

Design something equivalent to:

| Family | People | Intention | Amount | Payment | Status | Action |
|---|---:|---|---:|---|---|---|
| Example Family | 5 | Yes | $75 | Cash | Paid | View |
| Sample Family | 3 | No | $45 | e-Transfer | Paid | View |
| Demo Family | 4 | Yes | $30/$60 | Cash | Partial | Collect |

Use modern status indicators while keeping accessibility.

---

# 48. PROFESSIONAL REPORT STYLE

Committee reports should not simply mirror the dashboard.

Example:

ETCF logo

EDMONTON TAMIL CATHOLIC FAMILY

Monthly Financial Report

November 2026

SUMMARY

Collections      $X,XXX.XX  
Expenses         $X,XXX.XX  
Net              $X,XXX.XX

Then sections:

Revenue Breakdown  
Payment Breakdown  
Expenses  
Attendance Summary  
Reconciliation  
Notes

Footer:

Generated by ETCF Finance  
Generated on [date]

Do not include unnecessary personal data in committee summary reports.

---

# 49. PRIVACY

Personal registration data must be treated as private.

Do not put email addresses/phone numbers into aggregate committee reports unless explicitly exporting detailed registration data.

Use data minimization.

---

# 50. APPLICATION STATES

Handle polished:

- Loading
- Empty
- Error
- No permission
- Offline/network issue
- No Mass created
- No imports
- No transactions
- No expenses

Do not leave blank screens.

---

# 51. TESTING

Add appropriate automated tests.

Prioritize:

- calculator parser
- totals
- rate selection by effective date
- permissions
- import normalization
- duplicate detection
- financial calculations
- reconciliation differences
- reporting calculations

Test critical components/workflows.

Ensure:

`npm run build`

passes.

Ensure:

TypeScript has no unresolved errors.

Ensure:

lint passes if configured.

---

# 52. CODE QUALITY

Use:

- strict TypeScript
- modular components
- hooks appropriately
- services/repositories
- reusable UI components
- clean naming
- documented complex financial logic

Avoid:

- giant components
- duplicate business logic
- `any`
- hardcoded financial rates
- hardcoded role behaviour scattered everywhere
- unnecessary state management
- hidden magic numbers

---

# 53. DOCUMENTATION

Create a strong README.

Document:

- Application purpose
- Technology stack
- Local development
- Demo login
- Project architecture
- Environment variables
- Supabase setup
- Google Sheet setup
- Vercel deployment
- Production authentication
- User roles
- Database migrations
- Storage setup
- Security notes

Also create:

`.env.example`

Do not include secrets.

Potential placeholders may include:

`VITE_SUPABASE_URL=`

`VITE_SUPABASE_PUBLISHABLE_KEY=`

and server-only variables such as appropriate Supabase/server credentials and Google service-account configuration.

Do not invent an insecure secret-variable architecture.

---

# 54. LOCAL DEMO AUTHENTICATION

Because production Supabase is not configured yet, create an obvious DEV-ONLY local login.

Example options:

Admin  
Manager  
Viewer

Selecting one launches the demo session.

Display:

`Demo Mode`

somewhere subtly so it cannot be confused with production.

Make it impossible for this demo authentication method to accidentally operate when the application is configured for production.

---

# 55. LOCAL DEVELOPMENT RESULT

This task is NOT complete merely because code was generated.

After implementation:

1. Install dependencies.
2. Run lint/type checks.
3. Run tests.
4. Run production build.
5. Fix errors.
6. Launch the Vite application locally.
7. Keep the development server running.
8. Provide the local URL so I can inspect the application.

For example:

`http://localhost:5173`

If another port is assigned, provide the actual URL.

Do not stop after writing files.

---

# 56. VISUAL QA

Before presenting the application, inspect the actual rendered interface.

Review at minimum:

- Dashboard
- Mass list
- Mass detail
- Registration import
- Finance desk collection screen
- Payment calculator
- Expenses
- Invoice management
- Reports
- User management
- Settings
- Mobile/tablet layouts

Fix:

- overflow
- broken alignment
- excessive empty space
- unreadable charts
- weak hierarchy
- clipping
- inconsistent padding
- poor typography
- incorrect responsive tables

---

# 57. IMPLEMENTATION ORDER

Work autonomously in sensible phases.

Recommended sequence:

## Phase 1
Inspect ETCF assets/data and establish architecture.

## Phase 2
Create design system and application shell.

## Phase 3
Create domain/data models and demo repository.

## Phase 4
Dashboard and monthly Mass management.

## Phase 5
Registration import and mapping.

## Phase 6
Finance desk collection/payment/calculator workflow.

## Phase 7
Expenses and invoice management.

## Phase 8
Reporting/export.

## Phase 9
User roles/admin/settings/audit.

## Phase 10
Supabase schema, migrations, RLS and integration adapters.

## Phase 11
Testing/security checks.

## Phase 12
Visual QA.

## Phase 13
Run locally and present.

Do not ask me to approve each phase.

Make reasonable engineering decisions and continue.

---

# 58. KEY ACCEPTANCE WORKFLOW

The following scenario MUST work locally before declaring the system complete:

### Scenario

1. Login as Manager.

2. Create:
   `November 2026 Tamil Mass`

3. Import sample registration records.

4. Review automatic field mappings.

5. Confirm the import.

6. Search for a registrant.

7. See:
   - adults
   - children
   - total people
   - Mass intention

8. Enter:
   `5*15`

9. System calculates:
   `$75.00`

10. Choose:
   `Mass Offering`

11. Choose:
   `Cash`

12. Save payment.

13. Immediately see the attendee become:
   `Paid`

14. Enter another e-Transfer payment.

15. Add an expense:
   `Food — $150`

16. Attach a demo invoice/receipt.

17. Open the November dashboard.

18. Correctly see:
   - cash total
   - e-transfer total
   - total revenue
   - expenses
   - net amount

19. Reconcile cash.

20. Generate monthly financial report.

21. Export report/data.

22. Close the Mass period.

23. Confirm normal editing is restricted.

24. Login as Viewer.

25. Confirm Viewer can see data/reports but cannot modify finances.

26. Login as Admin.

27. Confirm Admin can manage authorized users/rates.

This workflow is mandatory.

---

# 59. IMPORTANT PRODUCT PRINCIPLE

The finance coordinator should not feel that they are maintaining a database.

They should feel like they are answering simple questions:

- Who is this family?
- How many people?
- What are they paying for?
- How much did they pay?
- How did they pay?
- Is it reconciled?
- What did ETCF spend?
- What did ETCF collect?
- What report does the committee need?

Design the entire system around these questions.

---

# 60. FINAL DELIVERABLE

At the end:

- Application must run locally
- UI must be polished
- Demo data must work
- Critical functionality must work
- Build must pass
- Tests should pass
- Supabase migrations must be prepared
- Production integration placeholders must be ready
- No real secrets required yet
- ETCF branding must be incorporated
- Google Sheet import architecture must be prepared
- Reports/export must work locally as far as possible
- README must explain production setup

Finally provide me with:

1. Local URL
2. Short summary of what was built
3. Demo login instructions
4. Main architecture
5. Database/schema summary
6. Files/folders created
7. Environment variables still required
8. Supabase setup remaining
9. Google service-account setup remaining
10. Vercel deployment steps remaining
11. Any important assumptions made

Do not deploy to production yet.

Do not request Supabase, Vercel, Google or Resend credentials yet.

First complete the local application and demonstrate the working system.

Once I approve the local functionality, I will provide the required production configuration and credentials.