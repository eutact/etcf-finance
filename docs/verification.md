# Local verification — 7 November 2026

**Latest review: [9 December 2026 · production preparation](december-production-review.md).** The sections below record earlier verification and are retained as history.

| Check | Result |
| --- | --- |
| TypeScript strict typecheck | Passed |
| ESLint | Passed, no warnings |
| Vitest | 69 tests passed across 3 suites |
| PostgreSQL | All 6 migrations applied; production RPC, RLS, allowlist, audit, money and import tests passed within the Vitest suite |
| Full browser regression | 20 passed across Chrome desktop/tablet/phone, WebKit and Firefox |
| Final receipt and advance-payment checks | 10 passed across the same 5 browser profiles |
| Final core-screen visual/accessibility rerun | 2 passed on desktop and phone |
| Production access smoke | Passed: no demo roles, no demo database, forged local demo session ignored, unconfigured Google sign-in disabled |
| Production build | Passed |
| Dependency audit | 0 known vulnerabilities reported |
| Local review server | HTTP 200 at http://127.0.0.1:5173/; left running |

The final targeted run repeats the mandatory workflow after the advance-payment dashboard correction and adds receipt-content validation. It supplements the full regression run. Screenshots/logs are in ignored `artifacts/verified-e2e`, `artifacts/final-targeted-e2e`, `artifacts/final-visual-e2e` and the associated `.log` files.

The financial acceptance scenario confirmed a $75.00 cash offering, $25.00 e-Transfer donation, $150.00 expense, $100.00 total collections and −$50.00 net; the PDF receipt rendered, reports downloaded, reconciliation closed the Mass, Viewer stayed read-only and Admin controls remained restricted by role. A payment received before the Mass date now appears correctly in that Mass's dashboard summary.

The accessibility run found no axe WCAG A/AA violations on the 14 scanned core routes or the collection drawer. Responsive checks covered 320–1920 px widths and short landscape. Dashboard, import mapping, collection drawer, receipt preview, financial report and phone/tablet screens were visually inspected.

This verifies the local application and database logic, not a deployed live service. Supabase Auth/Storage/Realtime, Google Workspace OAuth, private Sheets reads and Vercel functions still require the live configuration and acceptance gate in [production-setup.md](production-setup.md). No production data, email, deployment, commit or Git push was performed.

## Contextual help and FAQ update

- 40 browser checks passed in the final regression run (`artifacts/help-final-e2e.log`): Chrome desktop, tablet and phone, Firefox and WebKit.
- All 69 unit/domain/import-export/PostgreSQL tests passed (`artifacts/help-unit.log`).
- Strict typecheck, ESLint and production build passed (`artifacts/help-typecheck.log`, `artifacts/help-lint.log`, `artifacts/help-build.log`).
- The production sign-in smoke test passed (`artifacts/help-production-smoke.log`).
- Help tests cover search, topic filters, empty results, Enter/Space toggling, direct answer links, browser history, Viewer restrictions, preserved unsaved forms and sign-out propagation between tabs.
- Accessibility scans found no WCAG A/AA violations in the scanned core routes, opened FAQ answers, contextual explanations or collection drawer. Phone and desktop help screenshots were visually reviewed.
- A same-account session refresh now preserves form state; account/access changes still discard private cached state. Native drawer cleanup returns keyboard focus reliably to family search after payment, including in Firefox.

See [help-system.md](help-system.md) for research, design, content coverage and maintenance instructions. No push or deployment was performed.

## 8 November 2026 — simplified monthly workflow

See [simplification-review.md](simplification-review.md) for the current user flow and detailed results. The revised app passed 76 automated tests, 40 cross-browser regression checks, 10 month/report/rate checks and 4 final visual/workflow reruns. TypeScript, ESLint, production build, closed-production-access smoke and the dependency audit passed. The audit reported zero known vulnerabilities.

The local app is running at http://127.0.0.1:5173/ for review. New migrations were tested locally only. No production services were connected, and nothing was pushed, merged or deployed.
