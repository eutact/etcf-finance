import { useState } from "react";
import { Plus, Trash2, LockKeyhole, CheckCircle2 } from "lucide-react";
import type {
  MassPeriod,
  Registration,
  PaymentMethod,
  CollectionTransaction,
} from "../domain/models";
import { paymentMethods } from "../domain/models";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { calculateCents, money, amountText } from "../domain/money";
import { today, dateLabel } from "../domain/dates";
import { registrationBalance, categoryName } from "../domain/selectors";
import { Button, Drawer, Field, ErrorNotice, Status, Empty } from "./ui";
interface DraftLine {
  categoryId: string;
  quantity: string;
  unitCents: number;
  expression: string;
  overrideReason: string;
}
const amount = (text: string) => {
  try {
    return calculateCents(text);
  } catch {
    return null;
  }
};
export function PaymentPanel({
  mass,
  registration,
  onClose,
}: {
  mass: MassPeriod;
  registration: Registration | null;
  onClose: () => void;
}) {
  const { state, user, execute, busy, notify } = useFinance();
  const allowed =
    can(user, "write") && !["closed", "archived"].includes(mass.status);
  const firstCategory = registration ? "mass-offering" : "donation";
  const makeLine = (categoryId: string): DraftLine => {
    const rate = mass.rates.find((r) => r.categoryId === categoryId),
      quantity =
        rate?.basis === "person" && registration
          ? registration.adults + registration.children
          : 1;
    return {
      categoryId,
      quantity: String(quantity),
      unitCents: rate?.unitCents || 0,
      expression:
        rate?.basis === "manual"
          ? ""
          : `${quantity}*${amountText(rate?.unitCents || 0)}`,
      overrideReason: "",
    };
  };
  const [lines, setLines] = useState<DraftLine[]>([makeLine(firstCategory)]),
    [method, setMethod] = useState<PaymentMethod>("Cash"),
    [secondMethod, setSecondMethod] =
      useState<PaymentMethod>("Interac e-Transfer"),
    [split, setSplit] = useState(false),
    [firstAmount, setFirstAmount] = useState(""),
    [reference, setReference] = useState(""),
    [secondReference, setSecondReference] = useState(""),
    [notes, setNotes] = useState(""),
    [date, setDate] = useState(today()),
    [error, setError] = useState(""),
    [editing, setEditing] = useState<string | undefined>(),
    [reason, setReason] = useState(""),
    [voidReason, setVoidReason] = useState(""),
    [requestId] = useState(() => crypto.randomUUID());
  const values = lines.map((l) => amount(l.expression)),
    total = values.every((v) => v !== null)
      ? values.reduce<number>((a, v) => a + (v || 0), 0)
      : null;
  const paidFirst = split ? amount(firstAmount) : total;
  const secondAmount =
    total !== null && paidFirst !== null ? total - paidFirst : null;
  const history = state.transactions
    .filter(
      (t) =>
        t.massId === mass.id && t.registrationId === (registration?.id || null),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const balance = registration
    ? registrationBalance(state, registration)
    : null;
  const patch = (index: number, data: Partial<DraftLine>) =>
    setLines((old) =>
      old.map((line, i) => (i === index ? { ...line, ...data } : line)),
    );
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      if (
        total === null ||
        total <= 0 ||
        paidFirst === null ||
        paidFirst <= 0 ||
        (split && (!secondAmount || secondAmount < 0))
      )
        throw new Error("Check the calculation and split payment amounts.");
      await execute({
        type: "saveCollection",
        id: editing,
        requestId,
        massId: mass.id,
        registrationId: registration?.id || null,
        date,
        notes,
        reason,
        lines: lines.map((l, i) => ({
          ...l,
          quantity: Number(l.quantity),
          amountCents: values[i]!,
        })),
        payments: [
          { method, amountCents: paidFirst, reference },
          ...(split
            ? [
                {
                  method: secondMethod,
                  amountCents: secondAmount!,
                  reference: secondReference,
                },
              ]
            : []),
        ],
      });
      notify(
        editing
          ? "Collection corrected. The previous values are preserved in audit history."
          : `${money(total)} payment recorded${registration ? ` for ${registration.name}` : ""}.`,
      );
      onClose();
      window.requestAnimationFrame(() => {
        const input = document.getElementById("family-search");
        if (input instanceof HTMLInputElement) {
          input.focus();
          input.select();
        }
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const edit = (tx: CollectionTransaction) => {
    setEditing(tx.id);
    setLines(
      state.lines
        .filter((l) => l.transactionId === tx.id)
        .map((l) => ({ ...l, quantity: String(l.quantity) })),
    );
    const payments = state.payments.filter((p) => p.transactionId === tx.id);
    setMethod(payments[0]?.method || "Cash");
    setReference(payments[0]?.reference || "");
    setSplit(payments.length > 1);
    setFirstAmount(amountText(payments[0]?.amountCents || 0));
    setSecondMethod(payments[1]?.method || "Interac e-Transfer");
    setSecondReference(payments[1]?.reference || "");
    setNotes(tx.notes);
    setDate(tx.date);
    setReason("");
    document.getElementById("payment-calculation-0")?.focus();
  };
  const voidPayment = async (id: string) => {
    setError("");
    try {
      await execute({ type: "voidCollection", id, reason: voidReason });
      setVoidReason("");
      notify(
        "Collection voided. Its original records remain in audit history.",
      );
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Drawer
      title={registration ? "Family collection" : "General collection"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="payment-person">
        <span className="avatar large">
          {registration?.name.charAt(0) || "C"}
        </span>
        <div>
          <h3>{registration?.name || "Unlinked collection"}</h3>
          <p>
            {registration
              ? `${registration.adults} adults · ${registration.children} children above 5 · ${registration.adults + registration.children} people`
              : mass.title}
          </p>
          <small>
            {registration?.email}
            {registration?.phone ? ` · ${registration.phone}` : ""}
          </small>
        </div>
        {balance && <Status value={balance.status} />}
      </div>
      {registration?.intention && (
        <div className="intention-note">
          <strong>Mass intention</strong>
          <p>{registration.intention}</p>
        </div>
      )}
      {balance && (
        <div className="payment-balance">
          <div>
            <span>Suggested offering</span>
            <strong>{money(registration!.expectedCents)}</strong>
          </div>
          <div>
            <span>Offering received</span>
            <strong>{money(balance.credited)}</strong>
          </div>
          <div>
            <span>Outstanding</span>
            <strong>{money(balance.outstanding)}</strong>
          </div>
        </div>
      )}
      {error && <ErrorNotice message={error} />}{" "}
      {!allowed ? (
        <div className="read-only-note">
          <LockKeyhole size={17} />
          {can(user, "write")
            ? "This period is closed. Payments are read-only."
            : "Viewer access · financial records are read-only."}
        </div>
      ) : (
        <form onSubmit={save} className="payment-form">
          <div className="section-label">
            <h3>{editing ? "Correct collection" : "Record a payment"}</h3>
            <span>CAD</span>
          </div>
          {lines.map((line, index) => {
            const rate = mass.rates.find(
                (r) => r.categoryId === line.categoryId,
              ),
              overridden =
                values[index] !== null &&
                rate?.basis !== "manual" &&
                values[index] !== Number(line.quantity) * line.unitCents;
            return (
              <div className="collection-line" key={index}>
                <div className="line-controls">
                  <Field label="Category" help="offering-status">
                    <select
                      value={line.categoryId}
                      onChange={(e) => patch(index, makeLine(e.target.value))}
                    >
                      {state.categories
                        .filter((c) => c.type === "revenue" && c.active)
                        .map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Quantity">
                    <input
                      aria-label={`Quantity for line ${index + 1}`}
                      type="number"
                      min={1}
                      max={1000}
                      value={line.quantity}
                      onChange={(e) =>
                        patch(index, {
                          quantity: e.target.value,
                          ...(rate?.basis !== "manual" &&
                          values[index] ===
                            Number(line.quantity) * line.unitCents
                            ? {
                                expression: `${e.target.value || 0}*${amountText(line.unitCents)}`,
                              }
                            : {}),
                        })
                      }
                    />
                  </Field>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Remove line ${index + 1}`}
                      onClick={() =>
                        setLines((old) => old.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
                <Field
                  label="Amount or calculation"
                  help="calculator"
                  hint={
                    rate?.basis === "manual"
                      ? "Enter the amount received."
                      : `Snapshot rate: ${money(line.unitCents)} ${rate?.basis === "person" ? "per person" : rate?.basis === "family" ? "per family" : "per item"}.`
                  }
                >
                  <input
                    id={`payment-calculation-${index}`}
                    autoFocus={index === 0}
                    className="calculator-input"
                    inputMode="text"
                    placeholder="e.g. 5*15"
                    value={line.expression}
                    onChange={(e) =>
                      patch(index, { expression: e.target.value })
                    }
                  />
                </Field>
                <div
                  className={`calculated-result ${values[index] === null ? "invalid" : ""}`}
                  aria-live="polite"
                >
                  <span>Calculated amount</span>
                  <strong>
                    {values[index] === null
                      ? "Enter a calculation"
                      : money(values[index]!)}
                  </strong>
                </div>
                {overridden && (
                  <Field
                    label="Reason for a different amount"
                    help="different-amount"
                    hint="Partial payments and rate overrides are recorded in the audit log."
                  >
                    <input
                      required
                      minLength={3}
                      value={line.overrideReason}
                      onChange={(e) =>
                        patch(index, { overrideReason: e.target.value })
                      }
                    />
                  </Field>
                )}
              </div>
            );
          })}
          <Button
            variant="quiet"
            className="add-line"
            onClick={() => setLines((old) => [...old, makeLine("donation")])}
          >
            <Plus size={15} />
            Add another category
          </Button>
          <div className="form-grid">
            <Field label="Payment method" help="split-payment">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                {paymentMethods.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Transaction date" help="report-dates">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Payment reference (optional)">
            <input
              value={reference}
              placeholder="e-Transfer or cheque reference"
              onChange={(e) => setReference(e.target.value)}
            />
          </Field>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={split}
              onChange={(e) => {
                setSplit(e.target.checked);
                setFirstAmount(total ? amountText(total) : "");
              }}
            />
            Split across two payment methods
          </label>
          {split && (
            <div className="split-payments">
              <div className="form-grid">
                <Field label={`${method} amount`}>
                  <input
                    required
                    value={firstAmount}
                    onChange={(e) => setFirstAmount(e.target.value)}
                  />
                </Field>
                <Field label="Second payment method">
                  <select
                    value={secondMethod}
                    onChange={(e) =>
                      setSecondMethod(e.target.value as PaymentMethod)
                    }
                  >
                    {paymentMethods.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="calculated-result">
                <span>Second payment</span>
                <strong>
                  {secondAmount === null || secondAmount < 0
                    ? "Check amounts"
                    : money(secondAmount)}
                </strong>
              </div>
              <Field label="Second payment reference">
                <input
                  value={secondReference}
                  onChange={(e) => setSecondReference(e.target.value)}
                />
              </Field>
            </div>
          )}
          <Field label="Private notes (optional)">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
          {editing && (
            <Field label="Reason for correction" help="correct-payment">
              <input
                required
                minLength={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          )}
          <div className="payment-submit">
            <span>
              Total collection
              <strong>{total === null ? "—" : money(total)}</strong>
            </span>
            <Button
              type="submit"
              disabled={busy || total === null || total <= 0}
            >
              <CheckCircle2 size={17} />
              {busy
                ? "Saving payment…"
                : editing
                  ? "Save correction"
                  : `Record ${total !== null ? money(total) : ""} payment`}
            </Button>
          </div>
        </form>
      )}
      <div className="payment-history">
        <h3>Collection history</h3>
        {history.length ? (
          history.map((tx) => (
            <article className="history-payment" key={tx.id}>
              <div>
                <strong>{tx.number}</strong>
                <Status value={tx.status} />
                <span>{dateLabel(tx.date)}</span>
              </div>
              <ul>
                {state.lines
                  .filter((l) => l.transactionId === tx.id)
                  .map((l) => (
                    <li key={l.id}>
                      <span>{categoryName(state, l.categoryId)}</span>
                      <strong>{money(l.amountCents)}</strong>
                    </li>
                  ))}
              </ul>
              <p>
                {state.payments
                  .filter((p) => p.transactionId === tx.id)
                  .map(
                    (p) =>
                      `${p.method}: ${money(p.amountCents)}${p.reference ? ` (${p.reference})` : ""}`,
                  )
                  .join(" · ")}
              </p>
              {tx.voidReason && <p>Void reason: {tx.voidReason}</p>}
              {allowed && tx.status === "recorded" && (
                <div className="history-actions">
                  <Button variant="quiet" onClick={() => edit(tx)}>
                    Correct payment
                  </Button>
                  <details>
                    <summary>Void payment</summary>
                    <Field label="Reason for void" help="correct-payment">
                      <input
                        value={voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                      />
                    </Field>
                    <Button
                      variant="danger"
                      disabled={busy || voidReason.trim().length < 3}
                      onClick={() => voidPayment(tx.id)}
                    >
                      Confirm void
                    </Button>
                  </details>
                </div>
              )}
            </article>
          ))
        ) : (
          <Empty
            title="No collections recorded"
            description="The first payment will appear here."
          />
        )}
      </div>
    </Drawer>
  );
}
