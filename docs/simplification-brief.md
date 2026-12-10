# ETCF FINANCE — SIMPLIFY THE EXISTING SYSTEM

You are working on the existing **ETCF Finance** application for Edmonton Tamil Catholic Family.

The current direction is functionally good, but the system has become **too complicated and requires too many actions for a simple monthly Tamil Mass finance workflow**.

Your task is to REVISE and SIMPLIFY the existing application.

Do NOT rebuild blindly.

First:

1. Inspect the existing ETCF Finance code.
2. Inspect the ETCF assets, logo, colours and website files.
3. Inspect the supplied Google Form / monthly Mass sample spreadsheet.
4. Understand what has already been implemented.
5. Preserve useful existing functionality.
6. Remove unnecessary workflow complexity.
7. Improve the UX around the real ETCF workflow described below.

The application must remain premium, modern and professional.

Preferred stack remains:

- Vite
- React
- TypeScript
- Supabase
- Vercel
- Tailwind CSS
- Appropriate modern supporting libraries

---

# CORE PRINCIPLE

This is NOT intended to become QuickBooks or a complete accounting platform.

This is primarily:

**A simple monthly Tamil Mass collection and expense tracker.**

The finance person should be able to learn the system within minutes.

The most common workflow should require very few clicks.

Prioritize:

**speed → simplicity → accuracy → reporting**

over accounting complexity.

---

# REAL ETCF WORKFLOW

ETCF has a Tamil Mass every month.

Before the Mass, people complete a Google Form.

The resulting Google Sheet already contains information such as:

- Family / participant name
- Email
- Contact information
- Number of adults
- Number of children
- Mass intention
- Other registration information

The finance person DOES NOT collect payment online.

Payments are collected **in person during the Mass**.

Therefore the application should work around this workflow:

### Step 1
Create/select the month's Mass.

### Step 2
Import the Google Form Sheet.

### Step 3
The application shows all registered families.

### Step 4
Finance person searches/selects a family.

### Step 5
Enter how much they paid.

### Step 6
Choose payment method.

### Step 7
Save.

DONE.

That should be the primary experience.

Do not force unnecessary:

- payment line items
- invoices
- transaction creation screens
- reconciliation screens
- multiple-step wizards
- accounting categories

for every family.

Keep advanced functionality available only where useful.

---

# 1. SIMPLIFY THE NAVIGATION

Reduce the main navigation.

Preferred structure:

## Dashboard

## Monthly Masses

## Expenses

## Reports

Then place less frequently used items under:

## Settings

Settings may contain:

- Users
- Roles
- Rates
- Categories
- System Settings
- Audit History

Do NOT expose every database concept as a navigation item.

Remove unnecessary standalone navigation such as:

- Collections
- Attendees
- Reconciliation
- Invoices

if those can naturally exist inside their related Mass or Expense screens.

---

# 2. DASHBOARD — KEEP IT SIMPLE

The dashboard should immediately show the current month.

Example:

# November 2026 Tamil Mass

### Collection
$2,850

### Expenses
$620

### Net
$2,230

### Families Paid
42 / 51

Then show:

- Cash
- e-Transfer
- Other
- Paid Families
- Not Yet Paid

Below that:

### Recent Expenses

and

### Previous Months

Example:

October 2026  
September 2026  
August 2026

Do not overload the dashboard with too many charts.

Use perhaps:

- one monthly income vs expense chart
- one payment-method breakdown

Only if useful.

The dashboard should feel calm and immediately understandable.

---

# 3. MONTHLY MASSES

This is the centre of the application.

The Monthly Masses page should look something like:

# Monthly Masses

November 2026
Collection: $2,850
Expenses: $620
Net: $2,230
42 / 51 families paid

October 2026
Collection: $3,120
Expenses: $410
Net: $2,710

etc.

Provide:

**+ Add Monthly Mass**

Creating a Mass should be extremely simple.

Ask only for things actually needed:

- Mass name / month
- Date
- optional notes

Example:

`November 2026 Tamil Mass`

Do not require lots of setup.

---

# 4. GOOGLE SHEET IMPORT — MAKE THIS EASY

Inside a Mass, prominently show:

**Import Registrations**

Allow:

### Paste Google Sheet Link

or

### Upload CSV / Excel

The Google Form Sheet is the source of the family information.

Automatically detect as much as possible from the supplied example data.

Likely data includes:

- Timestamp
- Email
- Name / Contact Number
- Adults
- Children
- Mass intention
- Reading/prayer interest

Do not make the user map columns every month if the format has not changed.

### IMPORTANT

After the first successful mapping, remember the mapping.

When next month's sheet has the same Google Form structure:

Import it automatically.

Only show column mapping if:

- columns changed
- required columns cannot be identified
- there is ambiguity

The normal monthly experience should be:

Paste URL  
→ Preview  
→ Import

Not:

Paste URL  
→ configure everything again.

---

# 5. MASS DETAIL PAGE

This should be the main working screen for the finance person.

Example:

# November 2026 Tamil Mass

Collection: **$2,850**

Expenses: **$620**

Net: **$2,230**

42 / 51 Families Paid

Buttons:

**Import Sheet**

**Add Walk-In Family**

**Report**

Then show a large search field:

`Search family, email or phone...`

Below it, show all families.

Example:

---------------------------------

### Shirley Durai

2 Adults · 2 Children

Mass Intention: Yes

Payment

**$60.00 · Cash · Paid**

---------------------------------

### Anto Alex

2 Adults · 2 Children

Mass Intention: Yes

**Not Paid**

[ Record Payment ]

---------------------------------

The Mass detail page should be sufficient for almost all Mass-day work.

---

# 6. MAKE PAYMENT COLLECTION EXTREMELY FAST

When the finance person selects a family, do NOT send them through a large form.

Use a small side drawer, popup or inline panel.

Show:

### Anto Alex

Adults: 2  
Children: 2  
Total: 4

Mass Intention:
[display imported Mass intention]

Then:

### Amount

[ $________ ]

Allow calculator expressions directly.

Examples:

`5*15`

automatically becomes:

**$75.00**

Support:

- +
- -
- *
- /
- brackets
- decimal values

Do NOT use JavaScript `eval()`.

Use a safe parser.

Then:

### Payment Method

Use large easy buttons:

[ Cash ]

[ e-Transfer ]

[ Cheque ]

[ Other ]

Optional:

Notes

Then one primary action:

# Save Payment

That is all.

After saving:

- close the panel
- update totals immediately
- mark family Paid
- keep the user on the Mass page
- return focus to search

The next family should be processable immediately.

---

# 7. DO NOT OVERCOMPLICATE MASS OFFERING / MASS INTENTION PRICING

ETCF sometimes changes rates approximately every six months.

Keep a simple configurable rate system.

Under Settings:

# Rates

Example:

Mass Offering

$15 / person

Effective:
Jan 1, 2026

Mass Intention

$20

Allow Admin to change the rates with an effective date.

But on the collection screen, do not force complicated line-item management.

Instead provide simple suggestions.

Example:

4 eligible people

Current offering:
$15 × 4

Suggested:

**$60**

Then finance person can:

[ Use $60 ]

or enter another amount manually.

Mass intention can similarly show:

Mass Intention:
Yes

Suggested addition:
$20

But the user must retain control over the actual collected amount.

Historical months must preserve the rates applicable at the time.

---

# 8. ADD WALK-IN FAMILY

Sometimes someone may attend without completing the Google Form.

Add:

**+ Add Walk-In Family**

Only request:

- Name
- optional email
- optional phone
- adults
- children
- Mass intention if applicable

Then immediately allow payment entry.

Keep this fast.

---

# 9. PAYMENT STATUS

Use only simple statuses:

- Paid
- Not Paid
- Partial

Avoid unnecessary statuses unless truly needed.

Rows should visually show status immediately.

Allow filtering:

All

Paid

Not Paid

Partial

---

# 10. EXPENSES — SIMPLIFY THIS TOO

Create one simple Expenses page.

At the top:

# Expenses

This Month:

**$620**

Then:

**+ Add Expense**

Expense form should contain:

### Vendor / Paid To

### Amount

### Date

Default to today.

### Category

Examples:

- Food
- Church / Parish
- Liturgical
- Equipment
- Event
- Printing
- Administration
- Other

### Description

### Related Mass

Optional.

Then:

# Receipt / Invoice

This is IMPORTANT.

The vendor may provide:

- printed invoice
- PDF invoice
- digital receipt
- handwritten paper invoice
- handwritten receipt

The finance person must be able to record it immediately.

Provide TWO clear options:

## Take Photo

and

## Upload File

---

# 11. CAMERA RECEIPT CAPABILITY

On phones/tablets:

**Take Photo**

should open the device camera where supported.

Use an image file input designed for camera capture, with rear/environment camera preference when supported.

However:

Do NOT depend only on browser camera capture.

Always provide:

**Upload from Device**

as a fallback.

Support:

- JPG
- JPEG
- PNG
- HEIC if practical
- WebP
- PDF

The workflow should be:

Add Expense

Vendor:
ABC Catering

Amount:
$250

Description:
Food for November Tamil Mass

[ Take Photo of Receipt ]

Finance person photographs the handwritten invoice.

Show a thumbnail/preview.

Then:

**Save Expense**

DONE.

Do not require a separate invoice-creation workflow.

The receipt/invoice is simply an attachment to the Expense.

---

# 12. MULTIPLE RECEIPT PHOTOS

Allow multiple attachments where reasonable.

This is useful if a handwritten invoice has:

- front
- back
- multiple pages

Example:

Receipt Images

[ photo-1.jpg ]
[ photo-2.jpg ]

Do not make this complex.

---

# 13. RECEIPT STORAGE

In production:

Use Supabase Storage.

Create a PRIVATE bucket.

Example:

`expense-receipts`

Do NOT make invoices/receipts public.

Files should only be visible to authorized ETCF Finance users according to permissions.

Store only file metadata/path in the expense database record.

Do not store image Base64 strings in PostgreSQL.

---

# 14. OPTIONAL RECEIPT OCR — NOT REQUIRED NOW

Do NOT delay the application to build OCR.

The user will manually enter:

- vendor
- amount
- date
- description

The receipt/photo is supporting evidence.

Architect the code so OCR could potentially be added later.

But do not implement AI invoice parsing in this phase unless it is extremely trivial and completely optional.

---

# 15. EXPENSE LIST

Display expenses simply:

November 2026

ABC Catering  
Food for Tamil Mass  
Nov 15  
**$250**

Receipt 📎

St. XYZ Parish  
Hall Expense  
Nov 15  
**$150**

Receipt 📎

Allow:

- search
- month filter
- category filter

Clicking the expense shows its details and receipt/photo.

---

# 16. REPORTING

Keep the useful reporting capabilities already planned.

For each month generate a simple committee-ready report.

Example:

# ETCF
## November 2026 Financial Report

### Collection

Mass Collections: $2,850

Cash: $1,450  
e-Transfer: $1,300  
Other: $100

### Expenses

Food: $250  
Church: $200  
Other: $170

Total Expenses:

$620

### Net

# $2,230

### Attendance

Families Registered: 51  
Families Paid: 42

Then optional detailed tables.

Export:

- PDF
- Excel
- CSV where useful
- Print

Keep the report professional.

---

# 17. YEAR-END REPORT

Keep year-end reporting.

Allow:

**Export Year**

Example:

2026

Provide:

- total collections
- total expenses
- net
- monthly breakdown
- payment method totals
- expense categories

Allow Excel export of all detailed records.

---

# 18. ADMIN / MANAGER / VIEWER

Keep the existing roles.

## ADMIN

Can:

- everything
- manage users
- rates
- settings

## MANAGER

Can:

- import Mass sheets
- record payments
- add expenses
- upload receipt photos
- generate reports

## VIEWER

Can:

- view dashboards
- view Masses
- view expenses
- view reports

Cannot edit.

Do not clutter the UI with role complexity.

Handle permissions quietly behind the scenes.

Continue using secure server/database authorization and Supabase RLS architecture.

---

# 19. AUTH

Keep the existing closed ETCF authentication requirement.

Only approved:

`@edmontontamilcatholics.ca`

users should ultimately have access.

Also maintain an authorized user/allowlist rather than automatically allowing every domain account.

Local demo mode may remain until Supabase configuration is provided.

---

# 20. WHAT TO REMOVE OR SIMPLIFY

Review the existing project and remove unnecessary friction.

The following should NOT be required for the ordinary monthly workflow:

- Creating separate collection transactions manually
- Creating separate collection line items
- Separate attendee management screens
- Separate reconciliation workflow
- Separate invoice module
- Complex approval stages
- Accounting-style transaction IDs visible everywhere
- Too many financial statuses
- Multi-step registration import every month
- Complex rate selection
- Mandatory notes
- Complex Mass setup
- Excessive reporting configuration

The underlying database may remain structured properly.

But the UI should hide unnecessary complexity.

---

# 21. DATABASE PRINCIPLE

Keep the backend clean enough to support:

- monthly Masses
- registrations
- payments
- expenses
- attachments
- users
- rates
- audit logs

Do not over-normalize for theoretical future requirements.

The primary relationship should remain easy to understand:

Mass

→ Families

→ Payments

and

Mass

→ Expenses

An expense may also exist without being linked to a Mass.

---

# 22. AUDITABILITY

Keep basic audit history because this is nonprofit finance data.

Track important changes such as:

- payment added
- payment edited
- payment removed/voided
- expense added
- expense edited
- receipt uploaded
- Mass imported
- rate changed

But do not expose audit controls throughout the normal workflow.

Place audit history under Settings/Admin.

---

# 23. DESIGN

Continue with the premium ETCF dashboard direction.

The experience should resemble a polished modern financial/admin application.

But prioritize usability for volunteers.

Use:

- large search
- clear numbers
- clean tables
- obvious buttons
- readable typography
- clear Paid/Not Paid status
- excellent spacing

Avoid:

- gradients
- oversized UI
- excessive pill shapes
- unnecessary animations
- tiny controls
- complicated data tables
- overly technical terminology

Use ETCF branding from the existing files.

---

# 24. MOBILE / TABLET EXPERIENCE

This is now particularly important because expense receipt photos may be captured on a phone.

Make sure these screens work exceptionally well on mobile/tablet:

### Add Expense

### Take Receipt Photo

### View Receipt

### Search Family

### Record Payment

Do not simply shrink desktop forms.

Provide proper responsive UX.

---

# 25. IDEAL MONTHLY WORKFLOW

The application should make this entire process possible:

## Before Mass

Finance Manager logs in.

Clicks:

**+ Add Monthly Mass**

Creates:

November 2026 Tamil Mass

Clicks:

**Import Sheet**

Pastes Google Sheet URL.

System detects the familiar Google Form structure.

Shows:

51 Registrations Found

Clicks:

**Import 51 Families**

DONE.

---

## During Mass

Finance person opens:

November 2026 Tamil Mass

Searches:

`Anto`

Selects:

Anto Alex

System shows:

2 Adults  
2 Children  
Mass Intention: Yes

Amount:

`4*15`

System calculates:

$60

Select:

Cash

Clicks:

**Save Payment**

DONE.

Immediately searches for next family.

---

## Expense

Later receives a handwritten catering receipt.

Clicks:

**Expenses**

**+ Add Expense**

Vendor:
ABC Catering

Amount:
250

Category:
Food

Description:
November Tamil Mass food

Related Mass:
November 2026

Clicks:

**Take Photo**

Takes photo of handwritten receipt.

Preview appears.

Clicks:

**Save Expense**

DONE.

---

## End of Month

Opens November Mass.

Dashboard automatically shows:

Collection:
$2,850

Expenses:
$620

Net:
$2,230

Clicks:

**Generate Report**

DONE.

This is the target experience.

---

# 26. KEEP ADVANCED FEATURES IN THE BACKGROUND

Do not remove useful capabilities such as:

- exports
- year-end reporting
- audit trail
- security
- historical rates
- role permissions
- Supabase storage
- database integrity

But they should NOT make normal tasks harder.

Follow the principle:

**simple interface, robust backend.**

---

# 27. REVIEW THE EXISTING IMPLEMENTATION

Do not assume everything must be rewritten.

Identify:

### Keep
Good existing components/features.

### Simplify
Features that have too many steps.

### Merge
Screens that should become part of Mass or Expense pages.

### Remove
Features that add complexity without helping ETCF's actual workflow.

Reuse quality code where appropriate.

---

# 28. IMPLEMENT AND TEST LOCALLY

After making the changes:

1. Run lint.
2. Run TypeScript checks.
3. Run tests.
4. Run production build.
5. Fix all meaningful issues.
6. Launch the application locally.
7. Test the actual simplified workflows.

Test at minimum:

### Monthly Mass
Create Mass → Import sheet → Families appear.

### Collection
Search family → `5*15` → Cash → Save.

### Expense
Create expense → attach receipt → save.

### Mobile Expense
Verify camera/upload experience is responsive and functional.

### Reporting
Monthly totals correctly include collection and expenses.

### Roles
Viewer cannot edit.

---

# 29. VISUAL QA

Inspect the rendered application.

Specifically review:

- Dashboard
- Monthly Mass list
- Mass detail
- Google Sheet import
- Family search
- Payment panel
- Expenses
- Add Expense
- Receipt camera/upload
- Receipt preview
- Monthly report
- Mobile layouts

Fix any UX problem that makes common tasks require unnecessary actions.

---

# 30. IMPORTANT — DO NOT PUSH YET

THIS IS CRITICAL.

After completing the implementation and local testing:

### DO NOT:

- git push
- merge
- deploy to Vercel
- modify production
- connect production Supabase
- publish anything

until I review the changes.

Run the application locally and give me the local URL.

Then provide a short summary containing:

### What changed

### What was removed/simplified

### New monthly Mass workflow

### New payment workflow

### New expense/receipt photo workflow

### Screens changed

### Any assumptions made

### Tests/build result

Then explicitly tell me:

**Ready for your review. No changes have been pushed.**

STOP THERE.

Wait for my approval before performing any Git push, merge or deployment.

---

# FINAL PRODUCT PRINCIPLE

A finance volunteer should be able to use ETCF Finance without training.

For normal monthly operation, they should mainly need to understand four actions:

**Import Sheet**

**Find Family**

**Record Payment**

**Add Expense**

Everything else should support those actions rather than get in their way.

Make the application feel exceptionally simple on the surface while remaining secure and well engineered underneath.