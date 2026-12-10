import { useState } from "react";
import { Plus, CalendarClock, Save } from "lucide-react";
import type { RateSchedule, UnitBasis } from "../domain/models";
import { useFinance, errorMessage } from "../app/context";
import { money, amountText, calculateCents } from "../domain/money";
import { dateLabel, today } from "../domain/dates";
import { categoryName } from "../domain/selectors";
import {
  PageHeader,
  Panel,
  Button,
  Field,
  Drawer,
  ErrorNotice,
  Status,
} from "../components/ui";
export function Rates({
  categoriesOnly = false,
}: {
  categoriesOnly?: boolean;
}) {
  const { state, execute, notify } = useFinance(),
    [editing, setEditing] = useState<RateSchedule | null | undefined>(),
    [name, setName] = useState(""),
    [type, setType] = useState<"revenue" | "expense">("expense"),
    [error, setError] = useState("");
  const category = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await execute({
        type: "saveCategory",
        data: { id: crypto.randomUUID(), name, type, active: true },
      });
      setName("");
      notify("Category added.");
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title={categoriesOnly ? "Categories" : "Advanced rate schedules"}
        description="Change future collection guidance without rewriting financial history."
        actions={
          !categoriesOnly && (
            <Button onClick={() => setEditing(null)}>
              <Plus size={17} />
              New rate schedule
            </Button>
          )
        }
      />
      {error && <ErrorNotice message={error} />}
      {!categoriesOnly && (
        <div className="schedule-grid">
          {[...state.schedules]
            .sort((a, b) => a.from.localeCompare(b.from))
            .map((schedule) => (
              <Panel
                key={schedule.id}
                title={schedule.name}
                actions={
                  <Button variant="quiet" onClick={() => setEditing(schedule)}>
                    Edit
                  </Button>
                }
              >
                <div className="schedule-dates">
                  <CalendarClock size={16} />
                  {dateLabel(schedule.from)} —{" "}
                  {schedule.to ? dateLabel(schedule.to) : "Onward"}
                  <Status value={schedule.active ? "active" : "inactive"} />
                </div>
                <div className="definition-list">
                  {schedule.rates.map((rate) => (
                    <div key={rate.categoryId}>
                      <span>
                        {categoryName(state, rate.categoryId)}
                        <small>
                          {rate.basis === "person"
                            ? "Per person"
                            : rate.basis === "family"
                              ? "Per family"
                              : rate.basis === "flat"
                                ? "Flat rate"
                                : "User entered"}
                        </small>
                      </span>
                      <strong>
                        {rate.basis === "manual"
                          ? "Flexible"
                          : money(rate.unitCents)}
                      </strong>
                    </div>
                  ))}
                </div>
              </Panel>
            ))}
        </div>
      )}
      <Panel
        title="Collection & expense categories"
        description="Inactive categories remain in past records, but cannot be selected for new entries."
      >
        <div className="category-admin-grid">
          {["revenue", "expense"].map((group) => (
            <div key={group}>
              <h3>
                {group === "revenue"
                  ? "Revenue categories"
                  : "Expense categories"}
              </h3>
              {state.categories
                .filter((c) => c.type === group)
                .map((c) => (
                  <label className="category-toggle" key={c.id}>
                    <span>{c.name}</span>
                    <input
                      aria-label={`${c.name} category active`}
                      type="checkbox"
                      checked={c.active}
                      onChange={(e) =>
                        execute({
                          type: "saveCategory",
                          data: { ...c, active: e.target.checked },
                        })
                          .then(() => notify("Category availability updated."))
                          .catch((error) => setError(errorMessage(error)))
                      }
                    />
                  </label>
                ))}
            </div>
          ))}
        </div>
        <form className="inline-add-form" onSubmit={category}>
          <Field label="New category name">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Category type">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "revenue" | "expense")}
            >
              <option value="revenue">Revenue</option>
              <option value="expense">Expense</option>
            </select>
          </Field>
          <Button type="submit" variant="secondary">
            <Plus size={16} />
            Add category
          </Button>
        </form>
      </Panel>
      {editing !== undefined && (
        <ScheduleForm
          key={editing?.id || "new"}
          schedule={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
function ScheduleForm({
  schedule,
  onClose,
}: {
  schedule: RateSchedule | null;
  onClose: () => void;
}) {
  const { state, execute, busy, notify } = useFinance(),
    [name, setName] = useState(schedule?.name || ""),
    [from, setFrom] = useState(schedule?.from || today()),
    [to, setTo] = useState(schedule?.to || ""),
    [active, setActive] = useState(schedule?.active ?? true),
    [error, setError] = useState("");
  const [rates, setRates] = useState(() =>
    state.categories
      .filter((c) => c.type === "revenue" && c.active)
      .map((c) => {
        const rate = schedule?.rates.find((r) => r.categoryId === c.id);
        return {
          categoryId: c.id,
          amount: amountText(rate?.unitCents || 0),
          basis: rate?.basis || ("manual" as UnitBasis),
        };
      }),
  );
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await execute({
        type: "saveSchedule",
        data: {
          id: schedule?.id || crypto.randomUUID(),
          name,
          from,
          to: to || null,
          active,
          rates: rates.map((r) => ({
            categoryId: r.categoryId,
            unitCents: calculateCents(r.amount),
            basis: r.basis,
          })),
        },
      });
      notify("Rate schedule saved. Existing Mass snapshots are unchanged.");
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Drawer
      title={schedule ? "Edit rate schedule" : "New rate schedule"}
      onClose={onClose}
    >
      <form className="stack-form" onSubmit={save}>
        {error && <ErrorNotice message={error} />}
        <Field label="Schedule name">
          <input
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label="Effective from" help="rate-snapshots">
            <input
              type="date"
              required
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="Effective to (optional)">
            <input
              type="date"
              min={from}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Active schedule
        </label>
        <p className="muted small">
          Active date ranges cannot overlap. Set the previous schedule’s end
          date before adding its replacement.
        </p>
        <div className="rate-editor">
          {rates.map((rate, index) => (
            <div key={rate.categoryId}>
              <strong>{categoryName(state, rate.categoryId)}</strong>
              <Field label="CAD rate">
                <input
                  value={rate.amount}
                  onChange={(e) =>
                    setRates((old) =>
                      old.map((r, i) =>
                        i === index ? { ...r, amount: e.target.value } : r,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Unit basis" help="rate-basis">
                <select
                  value={rate.basis}
                  onChange={(e) =>
                    setRates((old) =>
                      old.map((r, i) =>
                        i === index
                          ? { ...r, basis: e.target.value as UnitBasis }
                          : r,
                      ),
                    )
                  }
                >
                  <option value="person">Per person</option>
                  <option value="family">Per family</option>
                  <option value="flat">Flat rate</option>
                  <option value="manual">User entered</option>
                </select>
              </Field>
            </div>
          ))}
        </div>
        <Button type="submit" disabled={busy}>
          <Save size={16} />
          Save schedule
        </Button>
      </form>
    </Drawer>
  );
}
