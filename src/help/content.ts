import type { Permission } from "../domain/permissions";

export const helpTopics = [
  {
    id: "getting-started",
    label: "Getting started",
    description: "Access, roles and your first Mass",
  },
  {
    id: "registrations",
    label: "Masses & families",
    description: "Periods, people and offering status",
  },
  {
    id: "imports",
    label: "Registration imports",
    description: "Files, private Sheets and duplicates",
  },
  {
    id: "collections",
    label: "Recording collections",
    description: "Calculator, split payments and corrections",
  },
  {
    id: "expenses",
    label: "Expenses & proof",
    description: "Paper invoices, photos and private receipts",
  },
  {
    id: "reconciliation",
    label: "Reconciliation",
    description: "Verified totals, closing and reopening",
  },
  {
    id: "reports",
    label: "Reports & exports",
    description: "Date ranges, printing and year-end records",
  },
  {
    id: "administration",
    label: "Administration",
    description: "Authorization, rates and financial defaults",
  },
  {
    id: "troubleshooting",
    label: "Troubleshooting",
    description: "Connection, file and access problems",
  },
] as const;
export type HelpTopic = (typeof helpTopics)[number]["id"];
interface FaqDefinition {
  id: string;
  topic: HelpTopic;
  question: string;
  answer: readonly string[];
  keywords?: string;
  action?: { label: string; to: string; permission?: Permission };
}
export const helpFaqs = [
  {
    id: "first-mass",
    topic: "getting-started",
    question: "How do I run the monthly Mass workflow?",
    answer: [
      "Add or open the Monthly Mass, choose Import Sheet, and paste the Google Sheet link or upload CSV / Excel. Familiar columns go straight to preview. Check the families and choose Import.",
      "During Mass, search for a family on the Mass page, enter the amount, choose Cash, e-Transfer, Cheque or Other, and Save Payment. Add expenses with receipt photos from Expenses, then use Report. Period review and closing are optional under Month options.",
    ],
    keywords: "quick start workflow steps guide",
    action: { label: "Open monthly Masses", to: "/masses" },
  },
  {
    id: "sign-in",
    topic: "getting-started",
    question: "Why can’t I sign in with my email?",
    answer: [
      "Production access requires both an email ending exactly in @edmontontamilcatholics.ca and active authorization from a Finance administrator. Having an ETCF email alone does not grant access.",
      "Ask a Finance administrator to check your exact email and active status. There is no public sign-up. If the sign-in screen says access is not configured, the administrator must finish the production setup.",
    ],
    keywords: "login Google authorization account password domain access",
  },
  {
    id: "roles",
    topic: "getting-started",
    question: "What can Admin, Manager and Viewer do?",
    answer: [
      "Admin manages users, rates, categories and settings, as well as finance operations. Manager records collections and expenses, imports registrations, reconciles Masses and accesses detailed financial exports. Viewer reviews records and exports summary reports without changing finances.",
      "Reopening a closed Mass requires an Admin or a Manager explicitly granted that permission. Help explains all workflows, but opening a help answer never changes your permissions.",
    ],
    keywords: "read only restricted role access edit permission",
  },
  {
    id: "demo-mode",
    topic: "getting-started",
    question: "What does Demo mode mean, and where is my data saved?",
    answer: [
      "The local demonstration uses fictional families, accounts, rates and receipts. Demo records and uploaded files stay in this browser. A different browser has a separate demonstration, and clearing browser storage removes its local records.",
      "Do not enter real financial records in Demo mode. Production uses the configured secure services. Admin can reset the local demonstration in Settings; resetting removes the current demo records and uploaded proof.",
    ],
    keywords: "local storage browser reset fictional backup offline",
    action: { label: "Open settings", to: "/settings" },
  },
  {
    id: "create-mass",
    topic: "registrations",
    question: "How do I add a monthly Mass?",
    answer: [
      "Open Monthly Masses and choose Add Monthly Mass. Enter the name, date and optional notes. The app preserves the rate schedule for that date automatically.",
      "If no schedule covers the date, ask an Admin to set the confirmed rates in Settings \u2192 Rates. You do not choose or configure rates for every family.",
    ],
    keywords: "monthly new period schedule snapshot",
    action: { label: "Create a Mass", to: "/masses/new", permission: "write" },
  },
  {
    id: "opening-cash",
    topic: "registrations",
    question: "What should I enter as opening cash?",
    answer: [
      "Enter only the cash float already available at the start of this Mass, such as change held at the finance desk. Use zero when there is no opening float.",
      "Opening cash is used for cash reconciliation. It is not new collection revenue and should not be recorded again as a family payment.",
    ],
    keywords: "float starting balance change cash drawer",
  },
  {
    id: "family-counts",
    topic: "registrations",
    question: "How are adults, children and the suggested offering calculated?",
    answer: [
      "Enter the number of adults and the number of children above age five. The per-person Mass Offering uses adults plus those children and the rate copied into this Mass.",
      "For example, 2 adults and 3 children above five at $15 per person gives a suggested offering of $75. Do not add children aged five or younger to the above-five field.",
    ],
    keywords: "kids people attendees quantity count children above 5",
  },
  {
    id: "mass-intention",
    topic: "registrations",
    question: "How does the intention suggestion work?",
    answer: [
      "The family\u2019s imported intention is shown in the payment panel. It does not automatically charge or collect a fee.",
      "When the Mass has a configured intention rate, you can use Add to include that suggested amount, or leave it out. The panel clearly indicates when the total includes an intention offering.",
    ],
    keywords: "prayer intention fee note category",
  },
  {
    id: "offering-status",
    topic: "registrations",
    question: "Why is a family Unpaid or Partial after making a donation?",
    answer: [
      "Offering status compares the family’s suggested Mass Offering with recorded collection lines in the Mass Offering category. A donation or another category does not automatically settle that offering.",
      "Paid means the offering is covered, Partial means some offering has been received, and Unpaid means none has been credited. A recorded waiver removes the outstanding offering without pretending cash was received. Review the category and family link if the status looks wrong.",
    ],
    keywords: "outstanding balance waived paid donation credit",
  },
  {
    id: "correct-registration",
    topic: "registrations",
    question: "Can I correct a family’s registration after importing it?",
    answer: [
      "A Manager or Admin can correct a registration while the Mass is editable. Supply a clear reason so another maintainer can understand the change.",
      "The original imported values remain read-only. Correcting attendance can change the suggested offering; it does not rewrite the payments already recorded. Review the family’s resulting balance.",
    ],
    keywords: "edit name phone adult children raw original audit",
  },
  {
    id: "import-file",
    topic: "imports",
    question: "How do I import the Google Form registrations?",
    answer: [
      "Inside the Mass, choose Import Sheet. Paste the private Google Sheet link or upload CSV / Excel with headings in the first row. Files are limited to 10 MB and 5,000 rows.",
      "Recognized or remembered columns go straight to preview. Check the families and choose Import. Column matching is only needed for missing, changed or ambiguous headings. Successful matches are remembered for later months.",
    ],
    keywords: "spreadsheet upload xlsx csv source file headers",
    action: {
      label: "Choose a Mass to import into",
      to: "/masses",
      permission: "write",
    },
  },
  {
    id: "column-mapping",
    topic: "imports",
    question: "Why am I being asked to match columns?",
    answer: [
      "The column structure has changed, a required name/adult column is missing, or more than one column could match. Choose the correct columns and preview the families.",
      "After a successful import, these matches are remembered. Next month\u2019s Sheet with the same headings can go straight to preview. Raw imported values remain unchanged.",
    ],
    keywords: "map mapping headers preview name and contact number",
  },
  {
    id: "duplicate-import",
    topic: "imports",
    question: "What happens to duplicate or invalid registrations?",
    answer: [
      "Possible family duplicates and invalid rows are flagged and skipped by default. Review a possible duplicate before choosing to include it; it may be the same family entered twice.",
      "Exact source rows that were already imported into the Mass are skipped on re-import. Import history preserves the original values and the counts imported or skipped. It does not silently merge families or replace their financial history.",
      "Nil, None and N/A attendee counts are treated as zero. No, None and similar empty Mass intention answers are left blank in the family record. Original answers stay in import history. For a form covering several events, rows with no Mass attendees are excluded; check those rows before importing.",
    ],
    keywords: "repeat duplicate missing invalid skipped fingerprint",
  },
  {
    id: "private-sheet",
    topic: "imports",
    question: "Can I import a private Google Sheet?",
    answer: [
      "Yes, once the administrator configures the private Sheets integration. Share the source spreadsheet with the organization’s configured import service account as Viewer; the Sheet does not need to be public.",
      "Paste its normal HTTPS docs.google.com/spreadsheets/d/… URL and optionally the exact tab name. If the integration is not configured or cannot read the Sheet, use a CSV or XLSX export while the administrator checks access. Local Demo mode does not connect to private Sheets.",
      "Each preview reads a snapshot of the sheet at that time. It is not a continuous live sync. Preview and import again when more responses arrive; exact previously imported rows are skipped and changed family responses need review.",
    ],
    keywords:
      "Google URL link tab sharing service account permission configured",
  },
  {
    id: "record-payment",
    topic: "collections",
    question: "How do I record a payment quickly?",
    answer: [
      "Open the Monthly Mass and search by family name, email or phone. Select the family, enter the actual amount, choose the payment method and Save Payment.",
      "The panel closes, totals and status update, and search is ready for the next family. Use the suggested amount button if helpful, or type a calculation such as 5*15. Notes are optional.",
    ],
    keywords: "collect finance desk search cash quick payment family",
    action: { label: "Open the finance desk", to: "/masses" },
  },
  {
    id: "calculator",
    topic: "collections",
    question: "How do I use the amount calculator?",
    answer: [
      "Enter an amount such as 75 or an arithmetic expression such as 5*15, (3*15)+25 or 100/2. Addition, subtraction, multiplication, division, decimals and parentheses are supported.",
      "The displayed calculated amount is the line total that will be recorded. Check it before saving. Money is rounded to cents at the final calculation; invalid expressions and negative final amounts are rejected.",
    ],
    keywords: "math arithmetic total multiply quantity amount formula 5*15",
  },
  {
    id: "split-payment",
    topic: "collections",
    question: "What if a family uses two payment methods?",
    answer: [
      "The normal payment panel uses one method for speed. Under Notes & other options, choose Split payment or other categories when you need to divide one collection between methods.",
      "The advanced split amounts must equal the collection total. References and additional categories stay optional and are not required for an ordinary family payment.",
    ],
    keywords: "split Interac eTransfer cheque card second method reference",
  },
  {
    id: "different-amount",
    topic: "collections",
    question:
      "What if a family pays a different amount from the suggested offering?",
    answer: [
      "Record the amount actually received. When a rate-based line differs from its suggested total, enter a meaningful reason, such as a partial offering or an approved exception.",
      "Use separate category lines for an additional donation or intention offering. Do not change historical rates or inflate a payment to make the family appear Paid. The family’s remaining offering and the audit history will reflect the actual record.",
    ],
    keywords: "override partial discount waiver exception reason suggested",
  },
  {
    id: "correct-payment",
    topic: "collections",
    question: "How do I correct or void a saved payment?",
    answer: [
      "Open the family and expand Payment history. Choose Correct or void a payment to access the detailed controls, then give a reason for the correction or void.",
      "History and audit records are preserved. Closed or archived periods are read-only; an authorized reopening is needed before changing a closed period.",
    ],
    keywords: "mistake edit void delete correction history audit",
  },
  {
    id: "expense-entry",
    topic: "expenses",
    question: "How do I add an expense in one save?",
    answer: [
      "Choose Expenses \u2192 Add Expense. Enter the vendor, amount, date, category and description, and optionally select a related Mass. The date defaults to today.",
      "Use Take Photo or Upload from Device to add proof and review the previews. Save Expense records the expense and its proof metadata together. Payment method, tax, invoice number and notes are under More details when needed.",
    ],
    keywords: "vendor expense status draft recorded reimbursed general period",
    action: {
      label: "Add an expense",
      to: "/expenses/new",
      permission: "write",
    },
  },
  {
    id: "included-tax",
    topic: "expenses",
    question: "Do I enter tax in addition to the invoice total?",
    answer: [
      "Enter the full amount paid, including tax, in Total amount including tax. If you record the tax separately, enter only the tax already included in that total.",
      "For a receipt totalling $105 with $5 tax, enter $105 as the total and $5 as included tax. The tax field does not add another $5 to the expense and cannot exceed the total.",
    ],
    keywords: "GST HST tax subtotal included total invoice",
  },
  {
    id: "expense-status",
    topic: "expenses",
    question: "How do expense statuses affect reports?",
    answer: [
      "Recorded and Reimbursed expenses count in financial totals. Draft expenses are unfinished and excluded; Void expenses stay in history but are excluded from totals.",
      "Check that the status matches what happened before preparing a report. Saving a photo does not pay a vendor or reimburse a volunteer.",
    ],
    keywords: "draft recorded reimbursed void status report totals",
  },
  {
    id: "paper-invoice",
    topic: "expenses",
    question: "How do I attach a paper or handwritten receipt?",
    answer: [
      "In Add Expense, choose Take Photo to use the device camera where supported. Photograph the invoice clearly, including vendor, date, items and total. A preview appears before you Save Expense.",
      "Upload from Device is always available for photos, scans or PDF invoices. Add more photos for front/back or multiple pages, or remove a preview before saving. JPG, PNG, WebP and PDF are supported up to 10 MB each. Convert HEIC to JPG or PDF first.",
    ],
    keywords:
      "paper in hand photo photograph camera scan proof receipt upload image HEIC attachment",
  },
  {
    id: "private-receipts",
    topic: "expenses",
    question: "Where can I find a saved receipt?",
    answer: [
      "Open the expense from Expenses or from its Monthly Mass. Its Invoices & receipts section lets authorized users view or download the linked proof. There is no separate invoice-creation step.",
      "Production proof stays in private storage with short-lived access links. Reopen View when a link expires. Local demo files stay only in this browser. Keep downloaded copies private.",
    ],
    keywords:
      "private storage download signed expired preview privacy evidence",
    action: { label: "Open invoices & receipts", to: "/expenses" },
  },
  {
    id: "duplicate-receipt",
    topic: "expenses",
    question: "Why does the app warn that a receipt matches another file?",
    answer: [
      "The selected file’s contents match a receipt already in the workspace. Check whether the same invoice or expense has already been entered before uploading it again.",
      "The warning is for review, not automatic proof of a duplicate expense. One document can support more than one record when appropriate; keep the reason clear in the expense notes.",
    ],
    keywords: "duplicate same photo hash warning invoice number",
  },
  {
    id: "reconcile-cash",
    topic: "reconciliation",
    question: "How is expected cash calculated?",
    answer: [
      "Expected cash equals opening cash plus recorded cash collections minus recorded cash expenses allocated to this Mass. Physically count the cash and enter that verified amount.",
      "Other payment methods compare their collection receipts only. They are not a full bank reconciliation and do not subtract non-cash expenses. Check those receipts against the transfer, cheque or card evidence you have verified.",
    ],
    keywords:
      "cash float balance reconciliation formula expected verified bank transfer",
  },
  {
    id: "reconciliation-difference",
    topic: "reconciliation",
    question: "What should I do when verified totals do not match?",
    answer: [
      "Check each method separately for missing receipts, a wrong payment method, a duplicated payment or a cash expense. Correct genuine entry errors while the Mass is editable; do not change figures merely to force a zero difference.",
      "Explain material differences in the reconciliation notes. The threshold applies to each payment method, even when one positive and one negative difference cancel in the overall total. Enter the amounts you actually verified and follow your committee’s review process.",
    ],
    keywords: "difference threshold mismatch variance notes shortage overage",
  },
  {
    id: "close-mass",
    topic: "reconciliation",
    question: "Do I have to reconcile or close a Mass to use it?",
    answer: [
      "No. Importing families, recording payments, saving expenses and generating reports do not require a reconciliation or closing step.",
      "Month options contains an optional Review & close period flow for committees that use it. Closing locks normal financial changes; it does not mark unpaid families Paid. Archiving is a separate permanent read-only action.",
    ],
    keywords: "close closed locked archive review unpaid finalize",
  },
  {
    id: "reopen-mass",
    topic: "reconciliation",
    question: "Who can reopen a closed Mass?",
    answer: [
      "An Admin, or a Manager explicitly allowed to reopen periods, can reopen a closed Mass with a reason. Ask an administrator if you cannot see the action.",
      "The previous reconciliation is retained. After correcting the records, review the changed totals and reconcile and close the Mass again. An archived period cannot be reopened through the normal workflow.",
    ],
    keywords: "unlock reopen archived reason authorized manager",
  },
  {
    id: "report-dates",
    topic: "reports",
    question:
      "Why do a monthly report and a Mass report show different totals?",
    answer: [
      "Date-range reports use the collection or expense date. A Mass-level report includes all activity linked to that Mass, including payments received before the Mass date.",
      "Select the intended report type, Mass and filters before exporting. Attendance and outstanding offering status use the family’s complete Mass ledger, so an earlier payment is still credited correctly. Dashboard Mass summaries also include advance payments.",
    ],
    keywords:
      "date range from to advance payment transaction date monthly period totals",
    action: { label: "Open reports", to: "/reports" },
  },
  {
    id: "report-filters",
    topic: "reports",
    question: "How do category and payment-method report filters work?",
    answer: [
      "In a collection report, a category or method filter finds whole collections containing that category or payment method. The rest of a matching collection, including its other lines or split payment, stays included.",
      "Use the breakdowns to see the category and payment-method amounts within those collections. An expense report can also be narrowed by category, payment method or vendor.",
    ],
    keywords:
      "filter split category collection report method whole transaction",
  },
  {
    id: "report-export",
    topic: "reports",
    question: "Which export should I choose, and can Viewers export?",
    answer: [
      "Use PDF or Print layout for a committee summary, XLSX for a structured workbook, and CSV for the selected summary or supported detailed report data. Viewers can export financial summaries; detailed workbooks containing registrations and source data require Manager or Admin access.",
      "Review the scope and totals before sharing. Keep detailed workbooks private. For Tamil or other complex scripts in entered text, use Print layout → Print / save PDF for browser font support.",
    ],
    keywords: "PDF Excel xlsx CSV print download summary detailed viewer Tamil",
  },
  {
    id: "annual-reports",
    topic: "reports",
    question: "Can I export monthly, annual and tax-year data?",
    answer: [
      "Reports opens with a month selector. More report options allows a custom date range. Choose Export Year for a complete annual report, then select Calendar year or Financial / tax reporting year and the starting year.",
      "Financial / tax reporting year uses the Admin-configured start month. It is a reporting range, not a tax filing. Confirm the required period with your tax preparer. PDF, Excel and CSV are available; detailed Excel workbooks require Manager or Admin access.",
    ],
    keywords: "annual yearly tax filing monthly export calendar financial year",
    action: { label: "Open annual reports", to: "/reports/year-end" },
  },
  {
    id: "record-retention",
    topic: "reports",
    question: "Can I keep the last two financial years and their receipts?",
    answer: [
      "Yes. The saved ledger supports multiple years and has no automatic two-year deletion. Year-end reports offer the current and previous two financial years, as well as other years present in the ledger. Closing or archiving a Mass preserves its records.",
      "Local demo data stays only in that browser and can be reset. Production records and original receipts use the organization’s database and private file storage. Keep approved year-end exports and arrange separate backups of both the database and receipt files. An Excel export contains receipt metadata, not the receipt files themselves.",
      "Your organization decides record retention with its tax preparer. Keeping two years available does not mean older records should be deleted. The application does not automatically file taxes or issue official charitable tax receipts.",
    ],
    keywords:
      "retention two years previous history archive backup receipts tax records",
  },
  {
    id: "application-version",
    topic: "troubleshooting",
    question: "Where can I find the version and recent bug fixes?",
    answer: [
      "Open About from the workspace footer or Settings → About this application. The page shows the version, improvements and bug fixes in plain language.",
      "Include the version when reporting an issue through your usual internal support channel. Admin users also see developer build information and actual commit messages when the build has Git metadata.",
    ],
    keywords: "about version release bug fixes developer commit build",
    action: { label: "About this application", to: "/about" },
  },
  {
    id: "year-end",
    topic: "reports",
    question: "What does the year-end export include?",
    answer: [
      "Choose the year basis and starting year. Financial / tax reporting year follows the start month set in Settings. For example, a year starting in April runs from April 1 through March 31 of the following year. Calendar year always covers January 1 through December 31.",
      "An authorized detailed workbook includes structured financial records and supporting metadata, such as registrations, collections, expenses, rate snapshots, reconciliation and import history. Invoice image/PDF files are kept in private storage; their binaries are not embedded in the workbook. A Viewer receives the summary version.",
    ],
    keywords: "year end fiscal annual data dump archive receipts backup",
    action: { label: "Open year-end reports", to: "/reports/year-end" },
  },
  {
    id: "rate-snapshots",
    topic: "administration",
    question: "How do I update the suggested rates?",
    answer: [
      "An Admin can open Settings \u2192 Rates, enter the Mass Offering per person and Mass Intention amount, choose the effective date and Save rates. Earlier schedules end automatically when needed.",
      "Existing Masses keep their copied rates. The normal payment screen shows suggestions; the collector controls the actual amount and does not manage line items for each family. Advanced schedules are available separately.",
    ],
    keywords: "rates price fee historical snapshot fixed schedule effective",
    action: {
      label: "Open rates & categories",
      to: "/settings/rates",
      permission: "admin",
    },
  },
  {
    id: "rate-basis",
    topic: "administration",
    question: "What do the rate unit bases mean?",
    answer: [
      "Per person uses the adults plus children-above-five count; per family uses one unit; manual leaves the amount to be entered when recording the collection.",
      "The calculator’s line total is still the amount recorded. Check quantities and reasons for any rate-based exception. A Mass intention note by itself never records an intention payment.",
    ],
    keywords: "rate unit basis person family manual price quantity",
  },
  {
    id: "authorize-user",
    topic: "administration",
    question: "How do I manage users and roles?",
    answer: [
      "An Admin can open Settings \u2192 Users & roles, authorize the person\u2019s exact ETCF email, choose a role and activate access. No invitation email is sent automatically.",
      "Deactivate access when it is no longer needed. At least one active Admin must remain. Financial changes still keep their original audit attribution.",
    ],
    keywords: "user email access activate deactivate final admin invitation",
    action: {
      label: "Open users & access",
      to: "/settings/users",
      permission: "admin",
    },
  },
  {
    id: "fiscal-year",
    topic: "administration",
    question: "What does changing the financial year start month affect?",
    answer: [
      "The setting changes the date range used by year-end reports. It does not change transaction dates, rewrite old payments or change a Mass’s rate snapshot.",
      "Agree the reporting convention with the committee before changing it. Choose the year in which the financial year starts when preparing a year-end report.",
    ],
    keywords: "fiscal year starts month settings reporting annual",
  },
  {
    id: "audit-history",
    topic: "administration",
    question: "Where can I see who changed a record?",
    answer: [
      "Admin and Manager can open Settings \u2192 Audit history to review important activity, actors, timestamps and correction reasons.",
      "The audit history and original import values cannot be edited. These controls stay outside the normal monthly collection workflow.",
    ],
    keywords: "audit who changed history original immutable reason",
    action: {
      label: "Open audit log",
      to: "/settings/audit",
      permission: "audit",
    },
  },
  {
    id: "lost-response",
    topic: "troubleshooting",
    question:
      "The connection failed while saving a payment. Should I save again?",
    answer: [
      "First check the family’s collection history or the Mass ledger after the connection returns. A missing confirmation does not always mean the payment was not saved.",
      "The same new-payment request can be retried without duplicating its saved collection. Avoid starting a separate new payment until you have checked for the original. If you remain unsure, ask the Finance administrator to review the ledger and audit history.",
    ],
    keywords:
      "network offline retry failed save duplicate slow connection error",
  },
  {
    id: "file-problem",
    topic: "troubleshooting",
    question: "Why won\u2019t a photo or invoice file upload?",
    answer: [
      "Use a genuine JPG, PNG, WebP or PDF, up to 10 MB per file and 10 files per expense. Changing the filename extension does not convert it. Convert HEIC to JPG or PDF first.",
      "If camera capture is unavailable, use Upload from Device. Check previews before saving. Upload errors leave the expense form and selected files available for retry; check the expense list after an uncertain connection response before creating another record.",
    ],
    keywords:
      "file image photo HEIC size unsupported type PDF preview expired upload",
  },
  {
    id: "support",
    topic: "troubleshooting",
    question: "How do I get more help without sharing private financial data?",
    answer: [
      "Contact your Finance administrator through the organization’s established internal channel. Share the Mass title or expense reference, what you were trying to do and the exact error message.",
      "Do not post family contact details, invoice images, detailed exports, passwords or access tokens in public messages. Mask unnecessary personal information in screenshots. This help centre does not send messages or upload your search terms to an outside service.",
    ],
    keywords: "contact support administrator help problem feedback privacy",
  },
] as const satisfies readonly FaqDefinition[];
export type HelpId = (typeof helpFaqs)[number]["id"];
export type HelpFaq = FaqDefinition & { id: HelpId };
export function findFaq(id: string): HelpFaq | undefined {
  return helpFaqs.find((faq) => faq.id === id);
}
export function faqLink(id: HelpId): string {
  const faq = findFaq(id)!;
  return `/help?topic=${faq.topic}#${id}`;
}
export function matchesHelp(faq: HelpFaq, query: string): boolean {
  const normalize = (value: string) =>
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const content = normalize(
    [
      faq.question,
      ...faq.answer,
      faq.keywords || "",
      helpTopics.find((topic) => topic.id === faq.topic)?.label || "",
    ].join(" "),
  );
  return words.every((word) => content.includes(word));
}
export interface HelpGuide {
  title: string;
  description: string;
  steps: readonly string[];
  questions: readonly HelpId[];
}
const guides: Record<string, HelpGuide> = {
  dashboard: {
    title: "Reading your dashboard",
    description: "Understand the period before comparing the totals.",
    steps: [
      "Choose a period for collections and expenses; the trend chart shows the last six months.",
      "Check outstanding offerings separately from revenue. A Mass summary includes all of that Mass’s linked payments.",
    ],
    questions: ["report-dates", "offering-status", "first-mass"],
  },
  masses: {
    title: "Managing monthly Masses",
    description:
      "Each period brings families, finances and supporting records together.",
    steps: [
      "Open an existing Mass or create one using its actual date and confirmed rates.",
      "Find families and record payments directly in the Mass. Use Import Sheet, Add Expense and Report for the next task; Month options contains detailed records and optional reconciliation.",
    ],
    questions: ["create-mass", "rate-snapshots", "close-mass"],
  },
  "new-mass": {
    title: "Creating a Mass",
    description:
      "Set up the period before importing families or recording money.",
    steps: [
      "Check the Mass date and location. An active rate schedule must cover the date.",
      "Enter opening cash only when you have a starting float; it is not collection revenue.",
    ],
    questions: ["create-mass", "opening-cash", "rate-snapshots"],
  },
  registrations: {
    title: "Checking family records",
    description: "Accurate people counts keep suggested offerings useful.",
    steps: [
      "Search by name, email or phone and check the adult and above-five child counts.",
      "Correct records with a reason. Imported source values stay unchanged.",
    ],
    questions: ["family-counts", "mass-intention", "correct-registration"],
  },
  collections: {
    title: "Using the finance desk",
    description: "Record the purpose, amount and method of each collection.",
    steps: [
      "Find and open the family, then check its people, intention note and offering balance.",
      "Enter the actual amount, category and method, save once and wait for confirmation. Press / outside a field to focus search.",
    ],
    questions: [
      "record-payment",
      "calculator",
      "split-payment",
      "offering-status",
      "lost-response",
    ],
  },
  imports: {
    title: "Importing registrations",
    description: "Map and preview before committing any rows.",
    steps: [
      "Choose CSV, XLSX or a configured private Google Sheet.",
      "Review column matches and invalid or duplicate rows, then confirm. The preview does not save registrations.",
    ],
    questions: [
      "import-file",
      "column-mapping",
      "duplicate-import",
      "private-sheet",
    ],
  },
  expenses: {
    title: "Recording expenses and proof",
    description: "Keep what was spent and its supporting evidence together.",
    steps: [
      "Record the full amount paid, including tax, and choose the Mass or a general organization expense.",
      "Choose Take Photo or Upload from Device, check the proof previews, then Save Expense once to save the expense and its proof together.",
    ],
    questions: [
      "expense-entry",
      "included-tax",
      "paper-invoice",
      "private-receipts",
    ],
  },
  invoices: {
    title: "Finding supporting proof",
    description: "Invoice files remain linked to their original expense.",
    steps: [
      "Filter by vendor, filename, amount, category or date to find the document.",
      "Use View / download to check the proof, or open its vendor link to review the expense.",
    ],
    questions: ["paper-invoice", "private-receipts", "file-problem"],
  },
  reconciliation: {
    title: "Reconciling a Mass",
    description: "Verify the real amounts before locking the period.",
    steps: [
      "Review collections and expenses, physically count cash and verify each other method’s receipts.",
      "Enter every verified total, explain material differences, then confirm the review and close.",
    ],
    questions: [
      "reconcile-cash",
      "reconciliation-difference",
      "close-mass",
      "reopen-mass",
    ],
  },
  reports: {
    title: "Choosing the right report",
    description: "Check the scope before downloading or sharing a report.",
    steps: [
      "Use a date-range report for money recorded in that range, or a Mass-level report for all activity linked to one Mass.",
      "Preview the totals, then choose PDF, print, XLSX or CSV. Detailed exports contain private records.",
    ],
    questions: [
      "report-dates",
      "report-filters",
      "report-export",
      "annual-reports",
    ],
  },
  "year-end": {
    title: "Preparing a year-end handover",
    description:
      "Use the financial year’s starting year and approved date convention.",
    steps: [
      "Check the financial year start month in Settings and choose its starting year.",
      "Review the summary before exporting. Supporting receipt files remain in private storage separately from workbook metadata.",
    ],
    questions: ["year-end", "fiscal-year", "report-export", "record-retention"],
  },
  users: {
    title: "Managing authorized access",
    description: "An ETCF email and an active authorization are both required.",
    steps: [
      "Use the person’s exact ETCF email and give only the role they need.",
      "Review active status and any Manager reopening permission. Preserve at least one active Admin.",
    ],
    questions: ["authorize-user", "roles", "sign-in"],
  },
  rates: {
    title: "Maintaining rates and categories",
    description: "Configure future operations while preserving past snapshots.",
    steps: [
      "Use confirmed rates and active effective dates that do not overlap.",
      "Check each unit basis. Existing Masses keep their original rates after a schedule change.",
    ],
    questions: ["rate-snapshots", "rate-basis", "different-amount"],
  },
  audit: {
    title: "Reviewing financial history",
    description: "Use recorded reasons to understand a change.",
    steps: [
      "Search or filter the audit log by the activity you need to review.",
      "Open the record details to compare the change. Audit history itself cannot be edited or deleted.",
    ],
    questions: ["audit-history", "correct-payment", "support"],
  },
  settings: {
    title: "Understanding workspace settings",
    description:
      "Financial defaults affect future operations and report ranges.",
    steps: [
      "Check the financial year start month and the material difference threshold with your committee.",
      "Use the integration statuses to identify setup problems. Demo reset removes local fictional records and proof.",
    ],
    questions: [
      "fiscal-year",
      "reconciliation-difference",
      "demo-mode",
      "private-sheet",
    ],
  },
  about: {
    title: "Version and application information",
    description:
      "Find release notes and the version to include in an issue report.",
    steps: [
      "Review improvements and bug fixes for the current version.",
      "Use Help & FAQs for workflow guidance, or contact your Finance administrator with the version and a record reference.",
    ],
    questions: ["application-version", "record-retention", "support"],
  },
};
export function guideForPath(path: string): HelpGuide | undefined {
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "masses") {
    if (parts[1] === "new") return guides["new-mass"];
    if (!parts[1]) return guides.masses;
    return guides[
      parts[2] === "import"
        ? "imports"
        : parts[2] === "collections"
          ? "collections"
          : parts[2] === "registrations"
            ? "registrations"
            : parts[2] === "expenses"
              ? "expenses"
              : parts[2] === "reconciliation" || parts[2] === "review"
                ? "reconciliation"
                : "collections"
    ];
  }
  if (parts[0] === "admin" || parts[0] === "settings")
    return guides[
      parts[1] === "system" || !parts[1]
        ? "settings"
        : parts[1] === "categories"
          ? "rates"
          : parts[1]
    ];
  if (parts[0] === "reports")
    return parts[1] === "print"
      ? undefined
      : guides[parts[1] === "year-end" ? "year-end" : "reports"];
  return guides[parts[0] === "attendees" ? "registrations" : parts[0]];
}
