import { useState, lazy, Suspense } from "react";
import { Search, Plus } from "lucide-react";
import type { MassPeriod, Registration } from "../domain/models";
import { useFinance } from "../app/context";
import { can } from "../domain/permissions";
import { registrationBalance, activeTransactions } from "../domain/selectors";
import { money } from "../domain/money";
import { Panel, Status, Button, Empty } from "../components/ui";
import { QuickPaymentPanel } from "../components/QuickPaymentPanel";
import { RegistrationPanel } from "../components/RegistrationPanel";
const PaymentPanel = lazy(() =>
  import("../components/PaymentPanel").then((m) => ({
    default: m.PaymentPanel,
  })),
);
export function Attendees({
  mass,
  walkIn = false,
  onWalkInClose,
}: {
  mass: MassPeriod;
  walkIn?: boolean;
  onWalkInClose: () => void;
}) {
  const { state, user } = useFinance(),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("All"),
    [selected, setSelected] = useState<Registration | null | undefined>(
      undefined,
    ),
    [edit, setEdit] = useState<Registration | undefined>(undefined),
    [advanced, setAdvanced] = useState(false);
  const editable =
    can(user, "write") && !["closed", "archived"].includes(mass.status);
  const label = (r: Registration) => {
    const s = registrationBalance(state, r).status;
    return s === "Unpaid" ? "Not Paid" : s === "Waived" ? "Paid" : s;
  };
  const normalized = (s: string) => s.toLowerCase().replace(/[\s()+.-]/g, "");
  const families = state.registrations.filter(
    (r) =>
      r.massId === mass.id &&
      normalized(`${r.name} ${r.email} ${r.phone}`).includes(
        normalized(search),
      ) &&
      (status === "All" || label(r) === status),
  );
  const current = selected
    ? state.registrations.find((r) => r.id === selected.id) || selected
    : selected;
  return (
    <Panel>
      <div className="family-search-bar">
        <label className="search-input">
          <Search size={21} />
          <input
            id="family-search"
            aria-label="Search family, email or phone"
            placeholder="Search family, email or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
          <kbd>/</kbd>
        </label>
        <select
          aria-label="Payment status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["All", "Paid", "Not Paid", "Partial"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="simple-family-list">
        {families.map((r) => {
          const b = registrationBalance(state, r),
            ids = new Set(
              activeTransactions(state, mass.id)
                .filter((t) => t.registrationId === r.id)
                .map((t) => t.id),
            ),
            payments = state.payments.filter((p) => ids.has(p.transactionId)),
            methods = [
              ...new Set(
                payments.map((p) =>
                  p.method === "Interac e-Transfer" ? "e-Transfer" : p.method,
                ),
              ),
            ];
          return (
            <article className="simple-family-row" key={r.id}>
              <button className="family-main" onClick={() => setSelected(r)}>
                <strong>{r.name}</strong>
                <span>
                  {r.adults} Adults · {r.children} Children
                </span>
                {r.intention && (
                  <span className="family-intention">
                    Mass intention: {r.intention}
                  </span>
                )}
                <small>
                  {r.email}
                  {r.phone && ` · ${r.phone}`}
                </small>
              </button>
              <div className="family-payment">
                <Status value={label(r)} />
                {b.received > 0 && (
                  <p>
                    <strong>{money(b.received)}</strong>
                    <span>{methods.join(" + ")}</span>
                  </p>
                )}
                <Button
                  variant={
                    label(r) === "Not Paid" && editable
                      ? "primary"
                      : "secondary"
                  }
                  onClick={() => setSelected(r)}
                >
                  {editable ? "Record Payment" : "View payment"}
                </Button>
                {editable && (
                  <button
                    className="text-link family-edit"
                    onClick={() => setEdit(r)}
                  >
                    Edit family
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!families.length && (
        <Empty
          title={
            state.registrations.some((r) => r.massId === mass.id)
              ? "No matching families"
              : "No families yet"
          }
          description="Import the registration sheet or add a walk-in family."
        />
      )}
      {editable && (
        <div className="family-list-footer">
          <Button variant="quiet" onClick={() => setSelected(null)}>
            <Plus size={16} />
            General collection
          </Button>
        </div>
      )}
      {current !== undefined &&
        (advanced ? (
          <Suspense fallback={<p role="status">Opening payment details…</p>}>
            <PaymentPanel
              mass={mass}
              registration={current}
              onClose={() => {
                setSelected(undefined);
                setAdvanced(false);
              }}
            />
          </Suspense>
        ) : (
          <QuickPaymentPanel
            mass={mass}
            registration={current}
            onClose={() => setSelected(undefined)}
            onAdvanced={() => setAdvanced(true)}
          />
        ))}
      {(walkIn || edit) && (
        <RegistrationPanel
          mass={mass}
          registration={edit || null}
          onClose={() => {
            setEdit(undefined);
            onWalkInClose();
          }}
          onSaved={(r) => {
            setEdit(undefined);
            onWalkInClose();
            if (!edit) setSelected(r);
          }}
        />
      )}
    </Panel>
  );
}
