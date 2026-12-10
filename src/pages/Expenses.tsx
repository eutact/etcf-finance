import { useEffect, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Plus,
  Search,
  ArrowLeft,
  Paperclip,
  Save,
  LockKeyhole,
  ChevronDown,
} from "lucide-react";
import type { Attachment, Expense, PaymentMethod } from "../domain/models";
import { paymentMethods } from "../domain/models";
import { useFinance, errorMessage } from "../app/context";
import { repositories } from "../repositories";
import { can } from "../domain/permissions";
import { categoryName } from "../domain/selectors";
import { today, dateLabel } from "../domain/dates";
import { money, calculateCents, amountText, sumCents } from "../domain/money";
import {
  Button,
  PageHeader,
  Metric,
  Field,
  Empty,
  ErrorNotice,
  Status,
  Panel,
} from "../components/ui";
import { Attachments } from "../components/Attachments";
import { ReceiptPicker } from "../components/ReceiptPicker";
export function Expenses({
  massId,
  embedded = false,
}: {
  massId?: string;
  embedded?: boolean;
}) {
  const { state, user } = useFinance(),
    [search, setSearch] = useState(""),
    [month, setMonth] = useState(massId ? "all" : today().slice(0, 7)),
    [category, setCategory] = useState("all");
  const related = state.expenses.filter((e) => !massId || e.massId === massId),
    data = related
      .filter(
        (e) =>
          (month === "all" || e.date.startsWith(month)) &&
          (category === "all" || category === e.categoryId) &&
          `${e.vendor} ${e.description} ${e.invoiceNumber}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
      .sort((a, b) => b.date.localeCompare(a.date)),
    thisMonth = related.filter(
      (e) =>
        e.date.startsWith(today().slice(0, 7)) &&
        !["draft", "void"].includes(e.status),
    ),
    mass = state.masses.find((m) => m.id === massId),
    editable =
      can(user, "write") &&
      (!mass || !["closed", "archived"].includes(mass.status));
  return (
    <>
      {!embedded && (
        <PageHeader
          title="Expenses"
          description="What was spent, and the receipt behind it."
          actions={
            editable && (
              <Link className="button primary" to="/expenses/new">
                <Plus size={18} />
                Add Expense
              </Link>
            )
          }
        />
      )}
      <div className="expense-total-row">
        <Metric
          label={embedded ? "Mass expenses" : "This month"}
          value={money(
            sumCents(
              (embedded ? related : thisMonth)
                .filter((e) => !["void", "draft"].includes(e.status))
                .map((e) => e.amountCents),
            ),
          )}
        />
        {embedded && editable && (
          <Link className="button primary" to={`/expenses/new?mass=${massId}`}>
            <Plus size={17} />
            Add Expense
          </Link>
        )}
      </div>
      <Panel>
        <div className="filter-bar">
          <label className="search-input flex-1">
            <Search size={18} />
            <input
              aria-label="Search expenses"
              placeholder="Search vendor or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Expense month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="all">All months</option>
            {[
              ...new Set([
                today().slice(0, 7),
                ...related.map((e) => e.date.slice(0, 7)),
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
          <select
            aria-label="Expense category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {state.categories
              .filter((c) => c.type === "expense")
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>
        <div className="simple-expense-list">
          {data.map((e) => (
            <Link
              className="simple-expense-row"
              to={`/expenses/${e.id}`}
              key={e.id}
            >
              <div>
                <h2>{e.vendor}</h2>
                <p>{e.description}</p>
                <small>
                  {dateLabel(e.date)} · {categoryName(state, e.categoryId)}
                </small>
                {state.attachments.some((a) => a.expenseId === e.id) && (
                  <span className="receipt-indicator">
                    <Paperclip size={14} />
                    Receipt
                  </span>
                )}
              </div>
              <div>
                <strong>{money(e.amountCents)}</strong>
                {["void", "draft"].includes(e.status) && (
                  <Status value={e.status} />
                )}
              </div>
            </Link>
          ))}
        </div>
        {!data.length && (
          <Empty
            title="No expenses found"
            description="Change the filters or add an expense."
          />
        )}
      </Panel>
    </>
  );
}
export function ExpenseEditor() {
  const { expenseId } = useParams();
  return <ExpenseForm key={expenseId || "new"} expenseId={expenseId} />;
}
type PendingAttachment = Omit<Attachment, "createdAt" | "createdBy">;
function ExpenseForm({ expenseId }: { expenseId?: string }) {
  const { state, user, execute, notify } = useFinance(),
    navigate = useNavigate(),
    [params] = useSearchParams(),
    [newId] = useState(() => crypto.randomUUID()),
    id = expenseId || newId,
    existing = state.expenses.find((e) => e.id === id);
  const [vendor, setVendor] = useState(existing?.vendor || ""),
    [amount, setAmount] = useState(
      existing ? amountText(existing.amountCents) : "",
    ),
    [date, setDate] = useState(existing?.date || today()),
    [category, setCategory] = useState(existing?.categoryId || "other-expense"),
    [description, setDescription] = useState(existing?.description || ""),
    [massId, setMassId] = useState(
      existing?.massId || params.get("mass") || "",
    ),
    [method, setMethod] = useState<PaymentMethod>(existing?.method || "Other"),
    [tax, setTax] = useState(existing ? amountText(existing.taxCents) : "0"),
    [invoice, setInvoice] = useState(existing?.invoiceNumber || ""),
    [notes, setNotes] = useState(existing?.notes || ""),
    [status, setStatus] = useState<Expense["status"]>(
      existing?.status || "recorded",
    ),
    [reason, setReason] = useState(""),
    [files, setFiles] = useState<File[]>([]),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    guard = useRef(false),
    uploads = useRef(new Map<File, PendingAttachment>());
  useEffect(
    () => () => {
      for (const attachment of uploads.current.values())
        void repositories.storage.remove(attachment.path, user).catch(() => {});
    },
    [user],
  );
  const mass = state.masses.find((m) => m.id === existing?.massId),
    editable =
      can(user, "write") &&
      existing?.status !== "void" &&
      (!mass || !["closed", "archived"].includes(mass.status));
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (guard.current) return;
    guard.current = true;
    setSaving(true);
    setError("");
    try {
      if (!editable) throw new Error("This expense is read-only.");
      const total = calculateCents(amount),
        taxAmount = calculateCents(tax || "0");
      if (total <= 0) throw new Error("Enter the amount paid.");
      if (taxAmount > total)
        throw new Error("Included tax cannot exceed the total.");
      if (existing && expenseId && reason.trim().length < 3)
        throw new Error("Add a short reason for changing this saved expense.");
      for (const file of files)
        if (!uploads.current.has(file))
          uploads.current.set(
            file,
            await repositories.storage.upload(file, id, user),
          );
      await execute({
        type: "saveExpense",
        id,
        data: {
          vendor,
          amountCents: total,
          date,
          categoryId: category,
          description,
          massId: massId || null,
          method,
          taxCents: taxAmount,
          invoiceNumber: invoice,
          notes,
          status,
        },
        attachments: files.map((file) => uploads.current.get(file)!),
        reason: reason || "Expense entered in person",
      });
      setFiles([]);
      uploads.current.clear();
      setReason("");
      notify("Expense and supporting proof saved.");
      if (!expenseId) navigate(`/expenses/${id}`, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      guard.current = false;
      setSaving(false);
    }
  };
  if (expenseId && !existing)
    return (
      <Empty
        title="Expense not found"
        description="Choose an available record from Expenses."
      />
    );
  return (
    <>
      <Link className="back-link" to="/expenses">
        <ArrowLeft size={16} />
        Expenses
      </Link>
      <PageHeader
        title={existing ? existing.vendor : "Add Expense"}
        description={
          existing
            ? `${dateLabel(existing.date)} · ${categoryName(state, existing.categoryId)}`
            : "Record the payment and attach its proof in one save."
        }
      />
      {error && <ErrorNotice message={error} />}{" "}
      {editable ? (
        <form className="form-panel simple-expense-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Vendor / Paid To">
              <input
                required
                minLength={2}
                maxLength={160}
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
              />
            </Field>
            <Field label="Amount (CAD)" help="included-tax">
              <input
                required
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {state.categories
                  .filter(
                    (c) =>
                      c.type === "expense" &&
                      (c.active || c.id === existing?.categoryId),
                  )
                  .map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Description" className="span-2">
              <input
                required
                minLength={2}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Field
              label="Related Mass (optional)"
              help="expense-entry"
              className="span-2"
            >
              <select
                value={massId}
                onChange={(e) => setMassId(e.target.value)}
              >
                <option value="">General organization expense</option>
                {state.masses
                  .filter(
                    (m) =>
                      !["closed", "archived"].includes(m.status) ||
                      m.id === existing?.massId,
                  )
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} · {dateLabel(m.date)}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          {existing && <Attachments expense={existing} allowUpload={false} />}
          <ReceiptPicker
            files={files}
            onChange={(next) => {
              for (const [file, attachment] of uploads.current.entries())
                if (!next.includes(file)) {
                  void repositories.storage
                    .remove(attachment.path, user)
                    .catch(() => {});
                  uploads.current.delete(file);
                }
              setFiles(next);
            }}
            disabled={saving}
          />
          <details className="quick-more expense-details">
            <summary>
              <span>
                <strong>More details (optional)</strong>
                <small>Payment method, tax, invoice number, status and notes</small>
              </span>
              <ChevronDown size={22} aria-hidden="true" />
            </summary>
            <div className="form-grid">
              <Field label="Payment method">
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                >
                  {paymentMethods.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </Field>
              <Field label="Included tax (CAD)" help="included-tax">
                <input value={tax} onChange={(e) => setTax(e.target.value)} />
              </Field>
              <Field label="Invoice number">
                <input
                  maxLength={120}
                  value={invoice}
                  onChange={(e) => setInvoice(e.target.value)}
                />
              </Field>
              <Field label="Status" help="expense-status">
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as Expense["status"])
                  }
                >
                  <option value="recorded">Recorded</option>
                  <option value="draft">Draft</option>
                  <option value="reimbursed">Reimbursed</option>
                  {existing && <option value="void">Void</option>}
                </select>
              </Field>
              <Field label="Notes" className="span-2">
                <textarea
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>
          </details>
          {existing && (
            <Field label="Reason for change">
              <input
                required
                minLength={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
          )}
          <div className="form-actions">
            <Link className="button secondary" to="/expenses">
              Cancel
            </Link>
            <Button type="submit" disabled={saving}>
              <Save size={17} />
              {saving ? "Saving expense & proof…" : "Save Expense"}
            </Button>
          </div>
        </form>
      ) : (
        existing && (
          <>
            <p className="read-only-note">
              <LockKeyhole size={16} />
              Read-only expense
            </p>
            <Panel>
              <div className="definition-list">
                {[
                  ["Amount", money(existing.amountCents)],
                  ["Description", existing.description],
                  ["Date", dateLabel(existing.date)],
                  ["Category", categoryName(state, existing.categoryId)],
                  [
                    "Related Mass",
                    mass?.title || "General organization expense",
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </Panel>
            <Attachments expense={existing} allowUpload={false} />
          </>
        )
      )}
    </>
  );
}
