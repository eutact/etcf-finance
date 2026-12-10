import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, ArrowRight, ArrowLeft } from "lucide-react";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { today, dateLabel } from "../domain/dates";
import { summarize } from "../domain/selectors";
import { money } from "../domain/money";
import {
  PageHeader,
  Field,
  Button,
  ErrorNotice,
  Empty,
  Status,
} from "../components/ui";
export function Masses() {
  const { state, user } = useFinance(),
    [search, setSearch] = useState("");
  const masses = [...state.masses]
    .filter((m) =>
      `${m.title} ${m.date}`.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHeader
        title="Monthly Masses"
        description="Choose a month to find families, record payments and view expenses."
        actions={
          can(user, "write") && (
            <Link className="button primary" to="/masses/new">
              <Plus size={18} />
              Add Monthly Mass
            </Link>
          )
        }
      />
      <label className="search-input mass-list-search">
        <Search size={18} />
        <input
          aria-label="Search Masses"
          placeholder="Search month or Mass name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="monthly-mass-list">
        {masses.map((m) => {
          const s = summarize(state, [m.id]);
          return (
            <Link
              className="monthly-mass-card"
              to={`/masses/${m.id}`}
              key={m.id}
            >
              <div className="monthly-mass-title">
                <div>
                  <span>{dateLabel(m.date, "MMMM yyyy")}</span>
                  <h2>{m.title}</h2>
                  <p>{dateLabel(m.date, "EEEE, MMMM d")}</p>
                </div>
                {["closed", "archived"].includes(m.status) && (
                  <Status value={m.status} />
                )}
                <ArrowRight size={19} />
              </div>
              <div className="month-card-totals">
                <div>
                  <span>Collection</span>
                  <strong>{money(s.revenue)}</strong>
                </div>
                <div>
                  <span>Expenses</span>
                  <strong>{money(s.spent)}</strong>
                </div>
                <div>
                  <span>Net</span>
                  <strong>{money(s.net)}</strong>
                </div>
                <div>
                  <span>Families paid</span>
                  <strong>
                    {s.paid} <small>/ {s.families}</small>
                  </strong>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {!masses.length && (
        <Empty
          title="No monthly Masses yet"
          description="Add a Mass, then import the family registrations."
        />
      )}
    </>
  );
}
export function NewMass() {
  const { state, execute, busy, notify } = useFinance(),
    navigate = useNavigate(),
    [title, setTitle] = useState(
      `${dateLabel(today(), "MMMM yyyy")} Tamil Mass`,
    ),
    [date, setDate] = useState(today()),
    [notes, setNotes] = useState(""),
    [error, setError] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const next = await execute({
        type: "createMass",
        title,
        date,
        notes,
        location: state.masses.at(-1)?.location || state.settings.organization,
        openingCashCents: 0,
      });
      notify("Monthly Mass added. Import your family registrations to begin.");
      navigate(
        `/masses/${next.masses.find((m) => m.date === date && m.title === title && !state.masses.some((old) => old.id === m.id))!.id}`,
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <Link className="back-link" to="/masses">
        <ArrowLeft size={16} />
        Monthly Masses
      </Link>
      <PageHeader
        title="Add Monthly Mass"
        description="Give this month a name and date. Its rates are preserved automatically."
      />
      {error && <ErrorNotice message={error} />}
      <form className="form-panel simple-mass-form" onSubmit={save}>
        <Field label="Mass name" help="create-mass">
          <input
            required
            minLength={3}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label="Date" help="rate-snapshots">
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Notes (optional)">
          <textarea
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <div className="form-actions">
          <Link className="button secondary" to="/masses">
            Cancel
          </Link>
          <Button type="submit" disabled={busy}>
            Add Monthly Mass <ArrowRight size={16} />
          </Button>
        </div>
      </form>
    </>
  );
}
