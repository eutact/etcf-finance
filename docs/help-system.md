> The volunteer workflow has since been simplified. See [simplification-review.md](simplification-review.md) for current navigation, direct payments and single-save proof capture. Shared FAQ answers are updated to that workflow; the old page-wide guide strip is no longer part of the working screens.

> **9 December 2026:** compact, collapsed page guides are restored in the shared layout and now follow the simplified Settings, family/payment and period-review routes. Expense guidance describes one save for expense and proof. FAQs now cover calendar/financial-year exports, retention, application versions and the snapshot nature of Sheets imports. See [December review](december-production-review.md).

# Contextual help and central FAQs

Implemented for the internal Finance project only. No CMS, public-website or database schema changes are required.

## Research and design

The design follows W3C's [consistent-help guidance](https://www.w3.org/WAI/WCAG22/Understanding/consistent-help): access to help stays in a predictable position. The header help icon and Support → Help & FAQs are present throughout the authenticated workspace. Basic sign-in/demo guidance is also available on the login screen.

W3C's [disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) informed the keyboard behavior. Short contextual explanations use native `details`/`summary` controls; central FAQ questions are buttons with `aria-expanded` and `aria-controls`. Help is available by keyboard and touch rather than only on hover.

The implementation has three layers:

1. **Page guidance:** collapsed “Help with this page” panels explain the current task and link to relevant FAQs. Contextual FAQ links open a separate tab, explicitly announced in the panel, so an unfinished form stays in place.
2. **Field guidance:** optional expandable explanations beside important controls cover rates, dates, people counts, offering status, calculations, split payments, tax, proof uploads, reconciliation, access and financial defaults. These disclosures do not submit forms or navigate away. `aria-details` connects each assisted control to its help.
3. **Help centre:** `/help` contains 40 FAQs across nine topics, client-side search, topic filters, answer counts, empty-search recovery, direct answer links, keyboard toggles and role-appropriate action links.

The help centre includes a start-to-finish Mass workflow and guidance for seeking internal support without exposing family details or invoice images. It does not invent a support email, send messages, search external services or upload search terms.

## Coverage

| Area | Guidance |
| --- | --- |
| Access and local demo | Activated ETCF accounts, Admin/Manager/Viewer, browser-local demo data |
| Masses and families | Mass date, rate snapshots, opening cash, attendance, intentions, offering balances |
| Imports | CSV/XLSX, private Google Sheets, mapping, preview, invalid rows and duplicate review |
| Collections | Exact calculator, categories, split methods, actual transaction date, exceptions, corrections and retry checks |
| Expenses and proof | General/Mass allocation, included tax, statuses, paper-invoice photos/scans, file limits, private previews |
| Reconciliation | Expected cash formula, verified amounts, method-level differences, closing, reopening and archiving |
| Reports | Date-range versus Mass scope, split-filter behavior, PDF/print/XLSX/CSV, detailed export permissions, year-end scope |
| Administration | Authorization, final Admin, effective rates, unit basis, fiscal year and audit history |
| Troubleshooting | Interrupted saves, unsupported/expired files and safe escalation to an administrator |

Help content explains permissions but does not grant them. Protected actions in answers are hidden when the signed-in user lacks that permission, and restricted administrative routes do not show an operational page guide to unauthorized roles.

## Shared content and maintenance

- `src/help/content.ts` is the single source for FAQ answers, topics, stable answer IDs, search matching and page-guide mappings.
- `src/components/Help.tsx` renders inline and page-level guidance.
- `Field` accepts a typed `help` ID, so a form and the central FAQ reuse the same explanation.
- `src/pages/HelpCentre.tsx` handles search, filtering, expandable answers and direct-link navigation.
- `tests/browser/help.spec.ts` exercises search, keyboard operation, topic/history navigation, permissions, responsive layouts, accessibility, draft preservation and cross-tab sign-out.

Keep FAQ IDs stable: contextual links use `/help?topic=expenses#paper-invoice`, for example. Update the shared answer when business behavior changes, then check its field and central-page presentations. Keep critical validation and irreversible-action notices visible in their existing locations; expandable help supplements those messages.

## Draft and session handling

Testing a separate help tab exposed a draft-reset issue. Demo authentication now ignores unrelated storage events. Refreshing the same authenticated account invalidates cached data without unmounting forms; a change of account or permissions still clears private cached state. The browser tests verify both preserved drafts and intentional sign-out propagation between tabs.

Native drawer cleanup also completes before the next focus handoff, so saving a payment reliably returns keyboard focus to family search in Firefox. Vite ignores generated browser-test artifacts so saving QA traces cannot reload an active development form.

## Verification

Final results: 40 browser checks and all 69 unit/domain/database tests passed. Typecheck, lint, production build and the fail-closed production sign-in check also passed. See `artifacts/help-*.log` for the logs. The full regression run includes the existing financial acceptance flow as well as help-specific tests on Chrome desktop/tablet/phone, WebKit and Firefox. Automated accessibility scans supplement visual inspection; they are not a certification for every device or assistive technology.

The temporary local server used by Playwright is stopped automatically after its tests. No commit, push or deployment is part of this change.
