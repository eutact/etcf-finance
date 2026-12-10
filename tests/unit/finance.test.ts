import { describe, it, expect } from "vitest";
import { calculateCents } from "../../src/domain/money";
import { executeCommand } from "../../src/domain/engine";
import { createSeed, demoUsers } from "../../src/repositories/seed";
import {
  reconciliationTotals,
  registrationBalance,
  selectSchedule,
  summarize,
} from "../../src/domain/selectors";
import type { FinanceState, FinanceCommand } from "../../src/domain/models";
function scenario() {
  let state = executeCommand(createSeed(), demoUsers.manager, {
    type: "createMass",
    title: "Acceptance test Mass",
    date: "2026-11-21",
    location: "Demo parish, Edmonton",
    notes: "Fictional acceptance test",
    openingCashCents: 10000,
  });
  const mass = state.masses.at(-1)!;
  state = executeCommand(state, demoUsers.manager, {
    type: "saveRegistration",
    massId: mass.id,
    data: {
      name: "Acceptance Family",
      email: "acceptance@example.invalid",
      phone: "780-555-0199",
      adults: 2,
      children: 3,
      interest: "Yes",
      intention: "Thanksgiving",
      notes: "",
    },
    reason: "",
  });
  return { state, mass, registration: state.registrations.at(-1)! };
}
function payment(
  _state: FinanceState,
  massId: string,
  registrationId: string,
): FinanceCommand {
  return {
    type: "saveCollection",
    massId,
    registrationId,
    date: "2026-11-21",
    notes: "",
    reason: "",
    lines: [
      {
        categoryId: "mass-offering",
        quantity: 5,
        unitCents: 1500,
        amountCents: 7500,
        expression: "5*15",
        overrideReason: "",
      },
    ],
    payments: [
      { method: "Cash", amountCents: 5000, reference: "" },
      {
        method: "Interac e-Transfer",
        amountCents: 2500,
        reference: "Fictional transfer",
      },
    ],
  };
}
describe("exact, bounded monetary expressions", () => {
  it.each([
    ["5*15", 7500],
    ["2*15+10", 4000],
    ["4 * 20", 8000],
    ["100-15", 8500],
    ["(3*15)+25", 7000],
    ["0.1+0.2", 30],
    ["1.005", 101],
    ["1/3*3", 100],
    ["1/3*0.015", 1],
    [".5+.25", 75],
    ["-5+10", 500],
    ["10/4", 250],
    ["2*(4+3)", 1400],
  ])("%s is exact in cents", (expression, expected) =>
    expect(calculateCents(expression)).toBe(expected),
  );
  it.each([
    "",
    "1/0",
    "-1",
    "1+",
    "(1+2",
    "alert(1)",
    "process.exit()",
    "1e3",
    "2**3",
    "1;DROP TABLE",
    "1000001",
    "NaN",
    "Infinity",
    "1.1234567",
    "1 2",
  ])("rejects %s", (value) => expect(() => calculateCents(value)).toThrow());
});
describe("finance domain invariants", () => {
  it("records split payments atomically, updates status and retains all line items", () => {
    const { state, mass, registration } = scenario();
    const updated = executeCommand(
      state,
      demoUsers.manager,
      payment(state, mass.id, registration.id),
    );
    expect(registrationBalance(updated, registration)).toMatchObject({
      status: "Paid",
      received: 7500,
      credited: 7500,
      outstanding: 0,
    });
    const summary = summarize(updated, [mass.id]);
    expect(summary.byMethod.Cash).toBe(5000);
    expect(summary.byMethod["Interac e-Transfer"]).toBe(2500);
    expect(summary.revenue).toBe(7500);
    expect(updated.audit.at(-1)?.action).toBe("Payment recorded");
    expect(state.transactions).toHaveLength(updated.transactions.length - 1);
  });
  it("rejects unbalanced splits and falsified calculator values", () => {
    const { state, mass, registration } = scenario();
    const cmd = payment(state, mass.id, registration.id);
    if (cmd.type !== "saveCollection") throw Error();
    cmd.payments[0].amountCents = 4999;
    expect(() => executeCommand(state, demoUsers.manager, cmd)).toThrow(
      /equal/,
    );
    cmd.payments[0].amountCents = 5000;
    cmd.lines[0].expression = "100";
    expect(() => executeCommand(state, demoUsers.manager, cmd)).toThrow(
      /calculation/,
    );
  });
  it("requires an audited reason for partial payments", () => {
    const { state, mass, registration } = scenario();
    const cmd = payment(state, mass.id, registration.id);
    if (cmd.type !== "saveCollection") throw Error();
    cmd.lines[0].amountCents = 3000;
    cmd.lines[0].expression = "30";
    cmd.payments = [{ method: "Cash", amountCents: 3000, reference: "" }];
    expect(() => executeCommand(state, demoUsers.manager, cmd)).toThrow(
      /reason/,
    );
    cmd.lines[0].overrideReason = "Partial offering received";
    const updated = executeCommand(state, demoUsers.manager, cmd);
    expect(registrationBalance(updated, registration).status).toBe("Partial");
    expect(updated.audit.at(-1)?.reason).toContain("Partial offering");
  });
  it("does not use donations to silently satisfy a Mass offering", () => {
    const { state, mass, registration } = scenario();
    const cmd = payment(state, mass.id, registration.id);
    if (cmd.type !== "saveCollection") throw Error();
    cmd.lines = [
      {
        categoryId: "donation",
        quantity: 1,
        unitCents: 0,
        amountCents: 7500,
        expression: "75",
        overrideReason: "",
      },
    ];
    const updated = executeCommand(state, demoUsers.manager, cmd);
    expect(registrationBalance(updated, registration)).toMatchObject({
      status: "Unpaid",
      received: 7500,
      outstanding: 7500,
    });
  });
  it("preserves original payments on void and updates financial totals", () => {
    const { state, mass, registration } = scenario();
    let updated = executeCommand(
      state,
      demoUsers.manager,
      payment(state, mass.id, registration.id),
    );
    const tx = updated.transactions.at(-1)!;
    updated = executeCommand(updated, demoUsers.manager, {
      type: "voidCollection",
      id: tx.id,
      reason: "Duplicate entry correction",
    });
    expect(
      updated.payments.filter((p) => p.transactionId === tx.id),
    ).toHaveLength(2);
    expect(updated.lines.some((l) => l.transactionId === tx.id)).toBe(true);
    expect(summarize(updated, [mass.id]).revenue).toBe(0);
    expect(registrationBalance(updated, registration).status).toBe("Unpaid");
  });
  it("snapshots effective rates and rejects overlapping schedules", () => {
    const { state, mass } = scenario();
    expect(
      selectSchedule(state.schedules, "2027-07-01").rates[0].unitCents,
    ).toBe(2000);
    const schedule = structuredClone(state.schedules[0]);
    schedule.rates[0].unitCents = 1900;
    const updated = executeCommand(state, demoUsers.admin, {
      type: "saveSchedule",
      data: schedule,
    });
    expect(
      updated.masses.find((m) => m.id === mass.id)?.rates[0].unitCents,
    ).toBe(1500);
    expect(() =>
      executeCommand(state, demoUsers.admin, {
        type: "saveSchedule",
        data: { ...schedule, id: crypto.randomUUID() },
      }),
    ).toThrow(/overlap/);
  });
  it("requires notes for offsetting material method differences", () => {
    const { state, mass } = scenario();
    const totals = reconciliationTotals(state, mass.id);
    expect(() =>
      executeCommand(state, demoUsers.manager, {
        type: "closeMass",
        massId: mass.id,
        verified: {
          ...totals,
          Cash: totals.Cash - 1000,
          "Interac e-Transfer": 1000,
        },
        notes: "",
      }),
    ).toThrow(/reason/);
  });
  it("freezes closed periods and only explicitly authorized users can reopen", () => {
    const { state, mass, registration } = scenario();
    let updated = executeCommand(state, demoUsers.manager, {
      type: "closeMass",
      massId: mass.id,
      verified: reconciliationTotals(state, mass.id),
      notes: "Verified",
    });
    expect(() =>
      executeCommand(
        updated,
        demoUsers.manager,
        payment(updated, mass.id, registration.id),
      ),
    ).toThrow(/closed/);
    expect(() =>
      executeCommand(updated, demoUsers.manager, {
        type: "reopenMass",
        massId: mass.id,
        reason: "Correction needed",
      }),
    ).toThrow(/permission/);
    updated = executeCommand(updated, demoUsers.admin, {
      type: "reopenMass",
      massId: mass.id,
      reason: "Correct a finance desk entry",
    });
    expect(updated.masses.find((m) => m.id === mass.id)?.status).toBe("open");
    expect(updated.reconciliations.at(-1)?.reopenedAt).not.toBeNull();
  });
  it("rejects viewer writes, manager administration and removing the final admin", () => {
    const { state } = scenario();
    expect(() =>
      executeCommand(state, demoUsers.viewer, {
        type: "createMass",
        title: "No permission",
        date: "2026-11-01",
        location: "Demo location",
        notes: "",
        openingCashCents: 0,
      }),
    ).toThrow(/permission/);
    expect(() =>
      executeCommand(state, demoUsers.manager, {
        type: "saveSettings",
        data: state.settings,
      }),
    ).toThrow(/permission/);
    expect(() =>
      executeCommand(state, demoUsers.admin, {
        type: "saveUser",
        data: { ...state.users[0], role: "viewer" },
      }),
    ).toThrow(/administrator/);
  });
  it("includes cash expenses and the opening float in cash reconciliation", () => {
    const { state, mass } = scenario();
    const updated = executeCommand(state, demoUsers.manager, {
      type: "saveExpense",
      data: {
        massId: mass.id,
        date: "2026-11-21",
        vendor: "Fictional kitchen",
        description: "Refreshments",
        categoryId: "food",
        amountCents: 1500,
        taxCents: 0,
        method: "Cash",
        invoiceNumber: "",
        notes: "",
        status: "recorded",
      },
      reason: "",
    });
    expect(reconciliationTotals(updated, mass.id).Cash).toBe(8500);
    expect(summarize(updated, [mass.id]).net).toBe(-1500);
  });
  it("makes a retried payment request idempotent", () => {
    const { state, mass, registration } = scenario();
    const original = payment(state, mass.id, registration.id);
    if (original.type !== "saveCollection") throw Error();
    const cmd = { ...original, requestId: crypto.randomUUID() };
    const first = executeCommand(state, demoUsers.manager, cmd),
      second = executeCommand(first, demoUsers.manager, cmd);
    expect(second.transactions.length).toBe(first.transactions.length);
    expect(second.audit.length).toBe(first.audit.length);
    expect(summarize(second, [mass.id]).revenue).toBe(7500);
    expect(() =>
      executeCommand(second, demoUsers.manager, {
        ...cmd,
        notes: "A different request",
      }),
    ).toThrow(/already used/);
  });
});
