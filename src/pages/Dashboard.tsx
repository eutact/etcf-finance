import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, CalendarDays, Receipt } from "lucide-react";
import { useFinance } from "../app/context";
import { can } from "../domain/permissions";
import { today, dateLabel } from "../domain/dates";
import { summarize } from "../domain/selectors";
import { money, sumCents } from "../domain/money";
import { PageHeader, Metric, Panel, Empty } from "../components/ui";
export function Dashboard() {
  const { state, user } = useFinance(),
    [month, setMonth] = useState(today().slice(0, 7));
  const masses = state.masses
      .filter((m) => m.date.startsWith(month))
      .sort((a, b) => b.date.localeCompare(a.date)),
    summary = summarize(
      state,
      masses.map((m) => m.id),
    ),
    general = state.expenses.filter(
      (e) =>
        !e.massId &&
        e.date.startsWith(month) &&
        !["draft", "void"].includes(e.status),
    ),
    spent = summary.spent + sumCents(general.map((e) => e.amountCents)),
    expenses = [...summary.expenses, ...general]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5),
    previous = [...new Set(state.masses.map((m) => m.date.slice(0, 7)))]
      .filter((m) => m < month)
      .sort()
      .reverse()
      .slice(0, 5),
    main = masses[0];
  return (
    <>
      <PageHeader
        eyebrow="This month at a glance"
        title={
          masses.length === 1
            ? main.title
            : `${dateLabel(month + "-01", "MMMM yyyy")} Tamil Mass`
        }
        description="Collections, expenses and the families behind them."
        actions={
          <>
            {can(user, "write") && !main ? (
              <Link className="button primary" to="/masses/new">
                <Plus size={18} />
                Add Monthly Mass
              </Link>
            ) : (
              main && (
                <Link className="button primary" to={`/masses/${main.id}`}>
                  Open {masses.length > 1 ? "latest Mass" : "Mass"}{" "}
                  <ArrowRight size={17} />
                </Link>
              )
            )}
          </>
        }
      />
      <div className="simple-month-toolbar">
        <label>
          Month
          <select
            aria-label="Dashboard month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {[
              ...new Set([
                today().slice(0, 7),
                ...state.masses.map((m) => m.date.slice(0, 7)),
                ...state.expenses.map((e) => e.date.slice(0, 7)),
              ]),
            ]
              .sort()
              .reverse()
              .map((m) => (
                <option key={m} value={m}>
                  {dateLabel(m + "-01", "MMMM yyyy")}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="metrics-grid">
        <Metric label="Collection" value={money(summary.revenue)} accent />
        <Metric label="Expenses" value={money(spent)} />
        <Metric label="Net" value={money(summary.revenue - spent)} />
        <Metric
          label="Families paid"
          value={`${summary.paid} / ${summary.families}`}
          detail={
            summary.partial ? `${summary.partial} partially paid` : undefined
          }
        />
      </div>
      <div className="simple-breakdown">
        <div>
          <span>Cash</span>
          <strong>{money(summary.byMethod.Cash)}</strong>
        </div>
        <div>
          <span>e-Transfer</span>
          <strong>{money(summary.byMethod["Interac e-Transfer"])}</strong>
        </div>
        <div>
          <span>Other methods</span>
          <strong>
            {money(
              summary.byMethod.Cheque +
                summary.byMethod.Card +
                summary.byMethod.Other,
            )}
          </strong>
        </div>
        <div>
          <span>Paid families</span>
          <strong>{summary.paid}</strong>
        </div>
        <div>
          <span>Not yet paid</span>
          <strong>{summary.unpaid + summary.partial}</strong>
        </div>
      </div>
      {!main && (
        <Empty
          title="Ready for this month?"
          description="Add the monthly Mass and import the registrations. General expenses for this month are still included above."
        />
      )}
      {masses.length > 1 && (
        <div className="month-mass-choices">
          {masses.map((m) => (
            <Link
              className="button secondary"
              to={`/masses/${m.id}`}
              key={m.id}
            >
              {m.title} · {dateLabel(m.date, "MMM d")}
              <ArrowRight size={15} />
            </Link>
          ))}
        </div>
      )}
      <div className="dashboard-bottom-grid">
        <Panel
          title="Recent expenses"
          actions={
            can(user, "write") && (
              <Link className="text-link" to="/expenses/new">
                Add expense <Plus size={14} />
              </Link>
            )
          }
        >
          {expenses.length ? (
            expenses.map((e) => (
              <Link
                className="expense-summary-row"
                to={`/expenses/${e.id}`}
                key={e.id}
              >
                <span className="expense-icon">
                  <Receipt size={17} />
                </span>
                <span>
                  <strong>{e.vendor}</strong>
                  <small>
                    {e.description} · {dateLabel(e.date)}
                  </small>
                </span>
                <strong>{money(e.amountCents)}</strong>
              </Link>
            ))
          ) : (
            <Empty description="No expenses for this month." />
          )}
        </Panel>
        <Panel
          title="Previous months"
          actions={
            <Link className="text-link" to="/masses">
              All Masses <ArrowRight size={14} />
            </Link>
          }
        >
          {previous.map((m) => {
            const ids = state.masses
                .filter((p) => p.date.startsWith(m))
                .map((p) => p.id),
              s = summarize(state, ids);
            return (
              <button
                className="previous-month-row"
                key={m}
                onClick={() => setMonth(m)}
              >
                <CalendarDays size={19} />
                <span>
                  <strong>{dateLabel(m + "-01", "MMMM yyyy")}</strong>
                  <small>
                    {money(s.revenue)} collected · {money(s.spent)} expenses
                  </small>
                </span>
                <ArrowRight size={16} />
              </button>
            );
          })}
          {!previous.length && (
            <Empty description="Previous monthly Masses will appear here." />
          )}
        </Panel>
      </div>
    </>
  );
}
