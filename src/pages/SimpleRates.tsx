import { useState } from "react";
import { Link } from "react-router-dom";
import { useFinance, errorMessage } from "../app/context";
import { today, dateLabel } from "../domain/dates";
import { money, amountText, calculateCents } from "../domain/money";
import { PageHeader, Field, Button, ErrorNotice } from "../components/ui";
export function SimpleRates() {
  const { state, execute, busy, notify } = useFinance(),
    current = state.schedules.find(
      (s) => s.active && s.from <= today() && (!s.to || s.to >= today()),
    ),
    [date, setDate] = useState(today()),
    [offering, setOffering] = useState(
      amountText(
        current?.rates.find((r) => r.categoryId === "mass-offering")
          ?.unitCents || 0,
      ),
    ),
    [intention, setIntention] = useState(
      amountText(
        current?.rates.find((r) => r.categoryId === "mass-intention")
          ?.unitCents || 0,
      ),
    ),
    [error, setError] = useState("");
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await execute({
        type: "changeRates",
        effectiveFrom: date,
        offeringCents: calculateCents(offering),
        intentionCents: calculateCents(intention),
      });
      notify("Rates saved. Existing Masses keep their original suggestions.");
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <Link className="back-link" to="/settings">
        Settings
      </Link>
      <PageHeader
        title="Rates"
        description="Simple suggestions for new Masses. The collector always controls the amount actually received."
      />
      {current && (
        <div className="current-rate-summary">
          <div>
            <span>Mass Offering</span>
            <strong>
              {money(
                current.rates.find((r) => r.categoryId === "mass-offering")
                  ?.unitCents || 0,
              )}{" "}
              <small>/ person</small>
            </strong>
          </div>
          <div>
            <span>Mass Intention</span>
            <strong>
              {money(
                current.rates.find((r) => r.categoryId === "mass-intention")
                  ?.unitCents || 0,
              )}
            </strong>
          </div>
          <p>Effective {dateLabel(current.from)}</p>
        </div>
      )}
      {error && <ErrorNotice message={error} />}
      <form className="form-panel simple-mass-form" onSubmit={save}>
        <Field label="Mass Offering per person (CAD)" help="rate-basis">
          <input
            inputMode="decimal"
            required
            value={offering}
            onChange={(e) => setOffering(e.target.value)}
          />
        </Field>
        <Field label="Mass Intention (CAD)" help="mass-intention">
          <input
            inputMode="decimal"
            required
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
          />
        </Field>
        <Field label="Effective from" help="rate-snapshots">
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <p className="small muted">
          Earlier schedules end automatically when needed. Historical Masses
          preserve their rates.
        </p>
        <Button type="submit" disabled={busy}>
          Save rates
        </Button>
      </form>
      <details className="month-options">
        <summary>Advanced rate schedules</summary>
        <div>
          <Link className="text-link" to="/settings/rates/schedules">
            Manage all schedules and unit bases
          </Link>
        </div>
      </details>
    </>
  );
}
