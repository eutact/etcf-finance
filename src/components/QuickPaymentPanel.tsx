import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type {
  MassPeriod,
  Registration,
  PaymentMethod,
  CollectionLine,
} from "../domain/models";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { calculateCents, money, amountText, sumCents } from "../domain/money";
import { registrationBalance, activeTransactions } from "../domain/selectors";
import { today, dateLabel } from "../domain/dates";
import { Drawer, Field, Button, ErrorNotice, Status } from "./ui";
export function QuickPaymentPanel({
  mass,
  registration,
  onClose,
  onAdvanced,
}: {
  mass: MassPeriod;
  registration: Registration | null;
  onClose: () => void;
  onAdvanced: () => void;
}) {
  const { state, user, execute, notify } = useFinance(),
    [expression, setExpression] = useState(""),
    [method, setMethod] = useState<PaymentMethod>("Cash"),
    [notes, setNotes] = useState(""),
    [intentionIncluded, setIntentionIncluded] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [requestId] = useState(() => crypto.randomUUID()),
    guard = useRef(false);
  const balance = registration
      ? registrationBalance(state, registration)
      : null,
    rate = mass.rates.find((r) => r.categoryId === "mass-offering"),
    intentionRate = mass.rates.find((r) => r.categoryId === "mass-intention"),
    eligible = registration ? registration.adults + registration.children : 1,
    suggested = balance?.outstanding || registration?.expectedCents || 0,
    intention =
      registration?.intention && intentionRate
        ? intentionRate.unitCents *
          (intentionRate.basis === "person" ? eligible : 1)
        : 0,
    editable =
      can(user, "write") && !["closed", "archived"].includes(mass.status);
  let amount = 0,
    calculationError = "";
  try {
    if (expression.trim()) amount = calculateCents(expression);
  } catch (e) {
    calculationError = errorMessage(e);
  }
  const history = activeTransactions(state, mass.id).filter(
    (t) => t.registrationId === (registration?.id || null),
  );
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guard.current) return;
    guard.current = true;
    setSaving(true);
    setError("");
    try {
      const total = calculateCents(expression);
      if (total <= 0) throw new Error("Enter the amount received.");
      const intentionAmount = intentionIncluded ? intention : 0;
      if (intentionAmount > total)
        throw new Error(
          "The total must cover the included intention offering, or remove that addition.",
        );
      const offering = total - intentionAmount;
      const lines: Omit<CollectionLine, "id" | "transactionId">[] = [];
      if (offering > 0)
        lines.push({
          categoryId: "mass-offering",
          quantity: eligible || 1,
          unitCents: rate?.unitCents || 0,
          amountCents: offering,
          expression: intentionIncluded
            ? amountText(offering)
            : expression.trim(),
          overrideReason: "Actual offering collected in person",
        });
      if (intentionAmount > 0)
        lines.push({
          categoryId: "mass-intention",
          quantity: intentionRate?.basis === "person" ? eligible : 1,
          unitCents: intentionRate?.unitCents || 0,
          amountCents: intentionAmount,
          expression: amountText(intentionAmount),
          overrideReason: "Intention offering selected by collector",
        });
      await execute({
        type: "saveCollection",
        requestId,
        massId: mass.id,
        registrationId: registration?.id || null,
        date: today(),
        notes,
        lines,
        payments: [{ method, amountCents: total, reference: "" }],
        reason: "",
      });
      notify(`${money(total)} payment saved.`);
      onClose();
      requestAnimationFrame(() => {
        const search = document.getElementById("family-search");
        if (search instanceof HTMLInputElement) {
          search.focus();
          search.select();
        }
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      guard.current = false;
      setSaving(false);
    }
  };
  return (
    <Drawer
      title={editable ? "Record Payment" : "Payment details"}
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <div className="quick-family">
        <h3>{registration?.name || "General collection"}</h3>
        {registration && (
          <p>
            {registration.adults} Adults · {registration.children} Children ·{" "}
            {eligible} Total
          </p>
        )}
        {registration?.intention && (
          <p className="quick-intention">
            <strong>Mass intention</strong>
            {registration.intention}
          </p>
        )}
      </div>
      {error && <ErrorNotice message={error} />}
      <form className="quick-payment-form" onSubmit={save}>
        {editable && (
          <>
            <Field label="Amount (CAD)" help="calculator">
              <input
                className="quick-amount"
                autoFocus
                inputMode="text"
                autoComplete="off"
                placeholder="e.g. 5*15"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                required
              />
            </Field>
            <div className="quick-calculated" aria-live="polite">
              {calculationError ? (
                <span className="field-error">{calculationError}</span>
              ) : (
                <>
                  <span>Amount received</span>
                  <strong>{money(amount)}</strong>
                </>
              )}
            </div>
            {registration && suggested > 0 && (
              <div className="quick-suggestion">
                <span>
                  {eligible} eligible people · {money(rate?.unitCents || 0)} per
                  person
                </span>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setExpression(amountText(suggested));
                    setIntentionIncluded(false);
                  }}
                >
                  Use {money(suggested)}
                </Button>
              </div>
            )}
            {intention > 0 && (
              <div className="quick-suggestion">
                <span>Suggested intention addition: {money(intention)}</span>
                <Button
                  variant="quiet"
                  onClick={() => {
                    setExpression(
                      amountText(
                        intentionIncluded
                          ? Math.max(0, amount - intention)
                          : (amount || suggested) + intention,
                      ),
                    );
                    setIntentionIncluded(!intentionIncluded);
                  }}
                >
                  {intentionIncluded
                    ? "Remove intention"
                    : `Add ${money(intention)}`}
                </Button>
              </div>
            )}
            {intentionIncluded && (
              <p className="small muted">
                This total includes {money(intention)} for the Mass intention.
              </p>
            )}
            <fieldset className="payment-method-buttons">
              <legend>Payment method</legend>
              {(["Cash", "Interac e-Transfer", "Cheque", "Other"] as const).map(
                (m) => (
                  <button
                    type="button"
                    key={m}
                    aria-pressed={method === m}
                    onClick={() => setMethod(m)}
                  >
                    {method === m && <Check size={15} />}
                    <span>{m === "Interac e-Transfer" ? "e-Transfer" : m}</span>
                  </button>
                ),
              )}
            </fieldset>
            <details className="quick-more">
              <summary>
                Notes & other options <ChevronDown size={15} />
              </summary>
              <Field label="Notes (optional)">
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <Button variant="quiet" disabled={saving} onClick={onAdvanced}>
                Split payment or other categories
              </Button>
            </details>
            <Button
              type="submit"
              className="quick-save"
              disabled={saving || !amount || !!calculationError}
            >
              {saving ? "Saving…" : "Save Payment"}
            </Button>
          </>
        )}
      </form>
      {history.length > 0 && (
        <details className="payment-history-simple" open={!editable}>
          <summary>Payment history · {history.length}</summary>
          {history.map((t) => (
            <div className="payment-history-row" key={t.id}>
              <span>
                {dateLabel(t.date)}
                <small>
                  {state.payments
                    .filter((p) => p.transactionId === t.id)
                    .map((p) =>
                      p.method === "Interac e-Transfer"
                        ? "e-Transfer"
                        : p.method,
                    )
                    .join(" + ")}
                </small>
              </span>
              <strong>
                {money(
                  sumCents(
                    state.payments
                      .filter((p) => p.transactionId === t.id)
                      .map((p) => p.amountCents),
                  ),
                )}
              </strong>
            </div>
          ))}
          {editable && (
            <Button variant="quiet" onClick={onAdvanced}>
              Correct or void a payment
            </Button>
          )}
        </details>
      )}
      {!editable && !history.length && (
        <p className="read-only-note">
          No payment recorded. This record is read-only.
        </p>
      )}
      {balance && (
        <div className="quick-balance">
          <span>Offering balance: {money(balance.outstanding)}</span>
          <Status
            value={
              balance.status === "Unpaid"
                ? "Not Paid"
                : balance.status === "Waived"
                  ? "Paid"
                  : balance.status
            }
          />
        </div>
      )}
    </Drawer>
  );
}
