import type {
  FinanceState,
  Registration,
  PaymentMethod,
  RateSchedule,
  Rate,
  CollectionTransaction,
} from "./models";
import { paymentMethods } from "./models";
import { sumCents } from "./money";
export function selectSchedule(
  schedules: RateSchedule[],
  date: string,
): RateSchedule {
  const matching = schedules.filter(
    (s) => s.active && s.from <= date && (!s.to || s.to >= date),
  );
  if (matching.length !== 1)
    throw new Error(
      matching.length
        ? "Rate schedules overlap. Ask an administrator to correct them."
        : "No active rate schedule covers this date. Ask an administrator to add one.",
    );
  return matching[0];
}
export function suggestedAmount(
  rates: Rate[],
  adults: number,
  children: number,
  categoryId = "mass-offering",
): number {
  const rate = rates.find((r) => r.categoryId === categoryId);
  if (!rate) return 0;
  return (
    rate.unitCents *
    (rate.basis === "person"
      ? adults + children
      : rate.basis === "manual"
        ? 0
        : 1)
  );
}
export function activeTransactions(
  state: FinanceState,
  massId?: string,
): CollectionTransaction[] {
  return state.transactions.filter(
    (t) => t.status === "recorded" && (!massId || t.massId === massId),
  );
}
export function registrationBalance(state: FinanceState, r: Registration) {
  const ids = new Set(
    activeTransactions(state, r.massId)
      .filter((t) => t.registrationId === r.id)
      .map((t) => t.id),
  );
  const received = sumCents(
    state.payments
      .filter((p) => ids.has(p.transactionId))
      .map((p) => p.amountCents),
  );
  const credited = sumCents(
    state.lines
      .filter(
        (l) => ids.has(l.transactionId) && l.categoryId === "mass-offering",
      )
      .map((l) => l.amountCents),
  );
  const outstanding = r.waived ? 0 : Math.max(0, r.expectedCents - credited);
  const status = r.waived
    ? "Waived"
    : outstanding === 0
      ? "Paid"
      : credited > 0
        ? "Partial"
        : "Unpaid";
  return { received, credited, outstanding, status };
}
export function summarize(state: FinanceState, massIds?: string[]) {
  const ids = new Set(massIds || state.masses.map((m) => m.id));
  const tx = activeTransactions(state).filter((t) => ids.has(t.massId)),
    txIds = new Set(tx.map((t) => t.id));
  const payments = state.payments.filter((p) => txIds.has(p.transactionId));
  const expenses = state.expenses.filter(
    (e) =>
      e.status !== "void" &&
      e.status !== "draft" &&
      (e.massId ? ids.has(e.massId) : !massIds),
  );
  const registrations = state.registrations.filter((r) => ids.has(r.massId));
  const revenue = sumCents(payments.map((p) => p.amountCents)),
    spent = sumCents(expenses.map((e) => e.amountCents));
  const byMethod = Object.fromEntries(
    paymentMethods.map((m) => [
      m,
      sumCents(
        payments.filter((p) => p.method === m).map((p) => p.amountCents),
      ),
    ]),
  ) as Record<PaymentMethod, number>;
  const statuses = registrations.map((r) => registrationBalance(state, r));
  return {
    revenue,
    spent,
    net: revenue - spent,
    byMethod,
    registrations,
    expenses,
    transactions: tx,
    families: registrations.length,
    adults: registrations.reduce((a, r) => a + r.adults, 0),
    children: registrations.reduce((a, r) => a + r.children, 0),
    people: registrations.reduce((a, r) => a + r.adults + r.children, 0),
    intentions: registrations.filter((r) => r.intention.trim()).length,
    expected: sumCents(
      registrations.map((r) => (r.waived ? 0 : r.expectedCents)),
    ),
    outstanding: sumCents(statuses.map((r) => r.outstanding)),
    paid: statuses.filter((r) => r.status === "Paid" || r.status === "Waived")
      .length,
    partial: statuses.filter((r) => r.status === "Partial").length,
    unpaid: statuses.filter((r) => r.status === "Unpaid").length,
    lines: state.lines.filter((l) => txIds.has(l.transactionId)),
  };
}
export function periodMethods(state: FinanceState, massId: string) {
  return summarize(state, [massId]).byMethod;
}
export function categoryName(state: FinanceState, id: string): string {
  return state.categories.find((c) => c.id === id)?.name || id;
}
export function reconciliationTotals(
  state: FinanceState,
  massId: string,
): Record<PaymentMethod, number> {
  const summary = summarize(state, [massId]),
    mass = state.masses.find((m) => m.id === massId);
  return {
    ...summary.byMethod,
    Cash:
      (mass?.openingCashCents || 0) +
      summary.byMethod.Cash -
      sumCents(
        summary.expenses
          .filter((e) => e.method === "Cash")
          .map((e) => e.amountCents),
      ),
  };
}
export function rangeSummary(state: FinanceState, from: string, to: string) {
  const masses = state.masses.filter((m) => m.date >= from && m.date <= to);
  const ids = new Set(masses.map((m) => m.id));
  const result = summarize({
    ...state,
    registrations: state.registrations.filter((r) => ids.has(r.massId)),
    transactions: state.transactions.filter(
      (t) => t.date >= from && t.date <= to,
    ),
    expenses: state.expenses.filter((e) => e.date >= from && e.date <= to),
  });
  const balances = result.registrations.map((r) =>
    registrationBalance(state, r),
  );
  return {
    ...result,
    masses,
    outstanding: sumCents(balances.map((b) => b.outstanding)),
    paid: balances.filter((b) => b.status === "Paid" || b.status === "Waived")
      .length,
    partial: balances.filter((b) => b.status === "Partial").length,
    unpaid: balances.filter((b) => b.status === "Unpaid").length,
  };
}
