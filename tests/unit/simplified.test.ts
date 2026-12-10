import { describe, it, expect } from "vitest";
import { executeCommand } from "../../src/domain/engine";
import { createSeed, demoUsers } from "../../src/repositories/seed";
import {
  confidentMapping,
  validateMapping,
} from "../../src/domain/import-mappings";
import { sampleMatrix, autoMap } from "../../src/domain/importing";
import { reportTables, monthlyBreakdown } from "../../src/services/exporting";
import type { FinanceCommand } from "../../src/domain/models";
describe("simplified workflow retains financial integrity", () => {
  it("recognizes the supplied Form shape but asks about ambiguous columns", () => {
    const headers = sampleMatrix[0] as string[];
    expect(confidentMapping(headers)).toBe(true);
    expect(confidentMapping([...headers, "Another family name"])).toBe(false);
    expect(() =>
      validateMapping(headers, { ...autoMap(headers), adults: "missing" }),
    ).toThrow(/missing/);
  });
  it("updates effective rates in one operation without changing existing Masses", () => {
    const original = createSeed(),
      mass = original.masses.find((m) => m.status === "open")!,
      saved = mass.rates.find(
        (r) => r.categoryId === "mass-offering",
      )!.unitCents;
    const next = executeCommand(original, demoUsers.admin, {
      type: "changeRates",
      effectiveFrom: "2026-11-01",
      offeringCents: 1700,
      intentionCents: 2000,
    });
    expect(
      next.masses
        .find((m) => m.id === mass.id)!
        .rates.find((r) => r.categoryId === "mass-offering")!.unitCents,
    ).toBe(saved);
    expect(
      next.schedules
        .find((s) => s.active && s.from === "2026-11-01")!
        .rates.find((r) => r.categoryId === "mass-offering")!.unitCents,
    ).toBe(1700);
    expect(next.schedules.find((s) => s.id === mass.scheduleId)!.to).toBe(
      "2026-10-31",
    );
    expect(() =>
      executeCommand(original, demoUsers.manager, {
        type: "changeRates",
        effectiveFrom: "2026-11-01",
        offeringCents: 1700,
        intentionCents: 2000,
      }),
    ).toThrow(/permission/);
  });
  it("saves expense and multiple proof references atomically, including a retry", () => {
    const original = createSeed(),
      id = crypto.randomUUID(),
      proof = (filename: string) => ({
        id: crypto.randomUUID(),
        expenseId: id,
        path: `invoices/2026/11/${crypto.randomUUID()}-${filename}`,
        filename,
        mime: "image/png",
        size: 500,
        hash: "a".repeat(64),
      });
    const cmd: FinanceCommand = {
      type: "saveExpense",
      id,
      data: {
        vendor: "Demo Kitchen",
        date: "2026-11-08",
        description: "Food for Mass",
        categoryId: "food",
        massId: null,
        amountCents: 25000,
        taxCents: 0,
        method: "Other",
        invoiceNumber: "",
        notes: "",
        status: "recorded",
      },
      attachments: [proof("front.png"), proof("back.png")],
      reason: "Expense entered in person",
    };
    let state = executeCommand(original, demoUsers.manager, cmd);
    state = executeCommand(state, demoUsers.manager, cmd);
    expect(state.expenses.filter((e) => e.id === id)).toHaveLength(1);
    expect(state.attachments.filter((a) => a.expenseId === id)).toHaveLength(2);
    const bad = { ...cmd, id: crypto.randomUUID() };
    expect(() => executeCommand(original, demoUsers.manager, bad)).toThrow(
      /belong/,
    );
    expect(original.expenses.some((e) => e.id === bad.id)).toBe(false);
  });
  it("retains a twelve-month year-end breakdown for summary and detailed workbooks", () => {
    const state = createSeed(),
      scope = {
        type: "year-end" as const,
        massId: null,
        from: "2026-01-01",
        to: "2026-12-31",
      };
    const rows = monthlyBreakdown(state, scope);
    expect(rows).toHaveLength(12);
    expect(rows.reduce((sum, row) => sum + row.net, 0)).toBe(
      rows.reduce((sum, row) => sum + row.revenue - row.spent, 0),
    );
    expect(reportTables(state, scope, false).MonthlySummary).toHaveLength(12);
    expect(reportTables(state, scope, true).MonthlySummary).toHaveLength(12);
  });
});
