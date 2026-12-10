import type { FinanceState } from "../domain/models";
import type { ReportScope } from "../services/exporting";
import { reportSummary, monthlyBreakdown } from "../services/exporting";
import { categoryName } from "../domain/selectors";
import { money } from "../domain/money";
import { timestampLabel, dateLabel, validDate } from "../domain/dates";
export function ReportDocument({
  state,
  scope,
}: {
  state: FinanceState;
  scope: ReportScope;
}) {
  const summary = reportSummary(state, scope),
    mass = state.masses.find((m) => m.id === scope.massId);
  return (
    <article className="report-document">
      <header>
        <img src="/brand/etcf-logo.png" alt="ETCF" />
        <div>
          <strong>EDMONTON TAMIL CATHOLIC FAMILY</strong>
          <span>Internal committee report · CAD</span>
        </div>
      </header>
      <div className="report-title">
        <p>
          {scope.type === "year-end"
            ? "YEAR-END SUMMARY"
            : scope.type === "expenses"
              ? "EXPENSE REPORT"
              : scope.type === "collections"
                ? "COLLECTION REPORT"
                : scope.type === "mass"
                  ? "MASS FINANCIAL REPORT"
                  : "MONTHLY FINANCIAL REPORT"}
        </p>
        <h2>
          {mass?.title ||
            (scope.type === "monthly" &&
            validDate(scope.from) &&
            scope.from.slice(0, 7) === scope.to.slice(0, 7)
              ? dateLabel(scope.from, "MMMM yyyy")
              : `${scope.from} — ${scope.to}`)}
        </h2>
        <span>
          {scope.from} to {scope.to}
        </span>
      </div>
      <section>
        <h3>Financial summary</h3>
        <div className="report-totals">
          <div>
            <span>Collections</span>
            <strong>{money(summary.revenue)}</strong>
          </div>
          <div>
            <span>Expenses</span>
            <strong>{money(summary.spent)}</strong>
          </div>
          <div>
            <span>Net result</span>
            <strong>{money(summary.net)}</strong>
          </div>
        </div>
      </section>
      <div className="report-two-columns">
        <section>
          <h3>Revenue breakdown</h3>
          <table>
            <tbody>
              {state.categories
                .filter((c) => c.type === "revenue")
                .map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.name}</th>
                    <td>
                      {money(
                        summary.lines
                          .filter((l) => l.categoryId === c.id)
                          .reduce((a, l) => a + l.amountCents, 0),
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3>Payment methods</h3>
          <table>
            <tbody>
              {Object.entries(summary.byMethod).map(([method, value]) => (
                <tr key={method}>
                  <th scope="row">{method}</th>
                  <td>{money(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section>
        <h3>Attendance & outstanding offerings</h3>
        <p>
          {summary.families} families · {summary.people} people ·{" "}
          {summary.adults} adults · {summary.children} children above 5 ·{" "}
          {summary.intentions} Mass intentions
        </p>
        <p>
          {summary.paid} paid · {summary.partial} partially paid ·{" "}
          {summary.unpaid} not paid
        </p>
        <p>
          Outstanding suggested offerings:{" "}
          <strong>{money(summary.outstanding)}</strong>
        </p>
      </section>
      <section>
        <h3>Expense categories</h3>
        <table>
          <tbody>
            {state.categories
              .filter((c) => c.type === "expense")
              .map((c) => ({
                name: c.name,
                amount: summary.expenses
                  .filter((e) => e.categoryId === c.id)
                  .reduce((total, e) => total + e.amountCents, 0),
              }))
              .filter((row) => row.amount > 0)
              .map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{money(row.amount)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>
      {scope.type === "year-end" && (
        <section>
          <h3>Monthly breakdown</h3>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Collection</th>
                <th>Expenses</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {monthlyBreakdown(state, scope).map((row) => (
                <tr key={row.month}>
                  <th scope="row">{row.month}</th>
                  <td>{money(row.revenue)}</td>
                  <td>{money(row.spent)}</td>
                  <td>{money(row.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <section>
        <h3>Recorded expenses</h3>
        {summary.expenses.length ? (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Vendor</th>
                <th>Category</th>
                <th className="numeric">Amount (CAD)</th>
              </tr>
            </thead>
            <tbody>
              {summary.expenses.map((e) => (
                <tr key={e.id}>
                  <td>{e.date}</td>
                  <td>{e.vendor}</td>
                  <td>{categoryName(state, e.categoryId)}</td>
                  <td>{money(e.amountCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No recorded expenses in this scope.</p>
        )}
      </section>
      {state.reconciliations
        .filter(
          (r) =>
            !r.reopenedAt &&
            (!scope.massId || r.massId === scope.massId) &&
            state.masses.some(
              (m) =>
                m.id === r.massId && m.date >= scope.from && m.date <= scope.to,
            ),
        )
        .map((r) => (
          <section key={r.id}>
            <h3>
              Reconciliation ·{" "}
              {state.masses.find((m) => m.id === r.massId)?.title}
            </h3>
            <p>
              Overall difference: <strong>{money(r.differenceCents)}</strong>
            </p>
            <p>{r.notes || "No differences noted."}</p>
          </section>
        ))}
      {scope.type === "collections" && (scope.categoryId || scope.method) && (
        <p className="report-note">
          Filters identify whole collections containing the selected category or
          payment method. Split payments remain complete.
        </p>
      )}
      <footer>
        <span>
          Generated by ETCF Finance · {timestampLabel(new Date().toISOString())}
        </span>
        <span>Confidential · Committee use</span>
      </footer>
    </article>
  );
}
