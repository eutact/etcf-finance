import { InlineHelp } from "../components/Help";
import { useState } from "react";
import { LockKeyhole, Unlock, CheckCircle2 } from "lucide-react";
import type { MassPeriod, PaymentMethod } from "../domain/models";
import { paymentMethods } from "../domain/models";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { reconciliationTotals, summarize } from "../domain/selectors";
import { money, calculateCents, amountText } from "../domain/money";
import { timestampLabel } from "../domain/dates";
import { Panel, Field, Button, ErrorNotice, Status } from "../components/ui";
export function Reconciliation({ mass }: { mass: MassPeriod }) {
  const { state, user, execute, busy, notify } = useFinance(),
    totals = reconciliationTotals(state, mass.id),
    summary = summarize(state, [mass.id]);
  const [verified, setVerified] = useState<Record<PaymentMethod, string>>(
      () =>
        Object.fromEntries(
          paymentMethods.map((m) => [m, totals[m] === 0 ? "0" : ""]),
        ) as Record<PaymentMethod, string>,
    ),
    [notes, setNotes] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [reason, setReason] = useState(""),
    [error, setError] = useState("");
  const latest = state.reconciliations
    .filter((r) => r.massId === mass.id)
    .at(-1);
  const closed = ["closed", "archived"].includes(mass.status);
  const parsed = Object.fromEntries(
    paymentMethods.map((m) => {
      try {
        return [m, calculateCents(verified[m])];
      } catch {
        return [m, null];
      }
    }),
  ) as Record<PaymentMethod, number | null>;
  const complete = paymentMethods.every((m) => parsed[m] !== null),
    net = paymentMethods.reduce(
      (sum, m) => sum + (parsed[m] === null ? 0 : parsed[m]! - totals[m]),
      0,
    ),
    material = paymentMethods.some(
      (m) =>
        parsed[m] !== null &&
        Math.abs(parsed[m]! - totals[m]) >=
          state.settings.materialDifferenceCents &&
        parsed[m] !== totals[m],
    );
  const close = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      if (!confirmed || !complete)
        throw new Error("Verify each payment method and confirm the review.");
      await execute({
        type: "closeMass",
        massId: mass.id,
        verified: parsed as Record<PaymentMethod, number>,
        notes,
      });
      notify(
        "Mass reconciled and closed. Normal financial editing is now locked.",
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const reopen = async () => {
    try {
      await execute({ type: "reopenMass", massId: mass.id, reason });
      notify(
        "Mass reopened. The reason and previous reconciliation remain in audit history.",
      );
      setReason("");
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <div className="subpage-heading">
        <div>
          <h2>Reconciliation</h2>
          <p>
            Compare the system with the amounts you have physically verified.
          </p>
        </div>
        <Status value={mass.status} />
      </div>
      {error && <ErrorNotice message={error} />}
      {closed && latest ? (
        <Panel
          title="This Mass is reconciled"
          description={`Closed ${timestampLabel(latest.createdAt)}. Normal editing is locked.`}
        >
          <div className="reconciliation-table">
            <div className="reconciliation-header">
              <span>Payment method</span>
              <span>System total</span>
              <span>Verified total</span>
              <span>Difference</span>
            </div>
            {paymentMethods.map((m) => (
              <div key={m}>
                <strong>{m}</strong>
                <span>{money(latest.totals[m])}</span>
                <span>{money(latest.verified[m])}</span>
                <strong>{money(latest.verified[m] - latest.totals[m])}</strong>
              </div>
            ))}
          </div>
          <p className="reconciliation-notes">
            <strong>Notes</strong>
            {latest.notes || "No differences noted."}
          </p>
          {mass.status === "closed" && can(user, "reopen") && (
            <div className="reopen-form">
              <Field
                label="Reason for reopening"
                help="reopen-mass"
                hint="Reopening is audited. The prior reconciliation stays on record."
              >
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <Button
                variant="secondary"
                disabled={busy || reason.trim().length < 3}
                onClick={reopen}
              >
                <Unlock size={16} />
                Reopen Mass
              </Button>
            </div>
          )}
        </Panel>
      ) : (
        <Panel
          title="Verify collections"
          description="Cash includes the opening float, less recorded cash expenses. Other methods compare collection receipts only."
        >
          <InlineHelp help="reconcile-cash" />
          <form onSubmit={close}>
            <div className="reconciliation-table">
              <div className="reconciliation-header">
                <span>Payment method</span>
                <span>Expected</span>
                <span>Physically verified</span>
                <span>Difference</span>
              </div>
              {paymentMethods.map((m) => (
                <div key={m}>
                  <strong>{m}</strong>
                  <span className="numeric">{money(totals[m])}</span>
                  <input
                    aria-label={`Verified ${m}`}
                    inputMode="decimal"
                    required
                    value={verified[m]}
                    disabled={!can(user, "close")}
                    placeholder={amountText(Math.max(0, totals[m]))}
                    onChange={(e) =>
                      setVerified((old) => ({ ...old, [m]: e.target.value }))
                    }
                  />
                  <span
                    className={
                      parsed[m] !== null && parsed[m] !== totals[m]
                        ? "difference-warning"
                        : "numeric"
                    }
                  >
                    {parsed[m] === null ? "—" : money(parsed[m]! - totals[m])}
                  </span>
                </div>
              ))}
            </div>
            <div className="reconciliation-total">
              <span>Overall difference</span>
              <strong>
                {complete ? money(net) : "Complete each verification"}
              </strong>
            </div>
            <Field
              help="reconciliation-difference"
              label={
                material
                  ? "Reconciliation notes (required)"
                  : "Reconciliation notes"
              }
              hint={`Explain any material difference of ${money(state.settings.materialDifferenceCents)} or more in an individual payment method.`}
            >
              <textarea
                required={material}
                minLength={material ? 3 : 0}
                rows={3}
                disabled={!can(user, "close")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <div className="reconciliation-review">
              <p>
                {summary.unpaid} unpaid and {summary.partial} partially paid
                registrations remain. Closing preserves these records; it does
                not mark them as paid.
              </p>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={!can(user, "close")}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                I have reviewed collections, expenses and outstanding offerings.
              </label>
            </div>
            {can(user, "close") ? (
              <Button type="submit" disabled={busy || !confirmed || !complete}>
                <LockKeyhole size={16} />
                Reconcile & close Mass
              </Button>
            ) : (
              <div className="read-only-note">
                <LockKeyhole size={16} />
                Viewer access · reconciliation is read-only.
              </div>
            )}
          </form>
        </Panel>
      )}
      <div className="audit-assurance">
        <CheckCircle2 size={16} />
        Closing freezes financial edits. Only an administrator or explicitly
        authorized manager can reopen a period.
      </div>
    </>
  );
}
