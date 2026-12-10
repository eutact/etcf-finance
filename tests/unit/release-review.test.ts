import { describe, it, expect } from "vitest";
import { annualRange, financialYearStart } from "../../src/domain/dates";
import {
  autoMap,
  tableFromMatrix,
  previewRegistrations,
} from "../../src/domain/importing";
import { createSeed, demoUsers } from "../../src/repositories/seed";
import { executeCommand } from "../../src/domain/engine";
import { reportTables } from "../../src/services/exporting";
import { guideForPath } from "../../src/help/content";

describe("December form and reporting regression", () => {
  it("handles multi-event forms without counting empty intentions or zero-attendee responses", async () => {
    const headers = [
      "Name and Contact Number",
      "Email Address",
      "Number of Adults Attending the Christmas Mass",
      "Number of Kids 6 years and above attending our Christmas Mass",
      "Please provide name of your kids, gender and age",
      "Please provide Mass intentions if any",
    ];
    const matrix = [
      headers,
      [
        "Example Family 780-555-0142",
        "family@example.invalid",
        "02",
        "Nil",
        "",
        "No",
      ],
      ["Carol Only", "carol@example.invalid", "0", "0", "", "None"],
      [
        "Second Family",
        "second@example.invalid",
        "1",
        "2",
        "",
        "For our family",
      ],
      ["Check Counts", "check@example.invalid", "two adults", "0", "", ""],
    ];
    const state = createSeed(),
      mass = state.masses.find((m) => m.status === "open")!;
    const table = tableFromMatrix(matrix, "Fictional multi-event form"),
      mapping = autoMap(headers);
    expect(mapping.children).toBe(headers[3]);
    const rows = await previewRegistrations(table, mapping, state, mass.id);
    expect(rows[0]).toMatchObject({
      adults: 2,
      children: 0,
      intention: "",
      phone: "780-555-0142",
      skip: false,
    });
    expect(rows[0].raw[headers[3]]).toBe("Nil");
    expect(rows[0].raw[headers[5]]).toBe("No");
    expect(rows[1].skip).toBe(true);
    expect(rows[2]).toMatchObject({
      children: 2,
      intention: "For our family",
      skip: false,
    });
    expect(rows[3].skip).toBe(true);
    const saved = executeCommand(state, demoUsers.manager, {
      type: "import",
      massId: mass.id,
      source: table.source,
      rows,
    });
    expect(saved.imports.at(-1)?.imported).toBe(2);
    const again = await previewRegistrations(table, mapping, saved, mass.id);
    expect(again.filter((r) => !r.skip)).toHaveLength(0);
  });
  it.each([
    [2024, 1, "2024-01-01", "2024-12-31"],
    [2023, 4, "2023-04-01", "2024-03-31"],
    [2023, 3, "2023-03-01", "2024-02-29"],
    [2024, 3, "2024-03-01", "2025-02-28"],
    [2026, 12, "2026-12-01", "2027-11-30"],
  ])("covers the full year from %i, month %i", (year, month, from, to) => {
    expect(annualRange(year, month)).toEqual({ from, to });
  });
  it("selects the fiscal starting year correctly around its boundary", () => {
    expect(financialYearStart("2026-03-31", 4)).toBe(2025);
    expect(financialYearStart("2026-04-01", 4)).toBe(2026);
  });
  it("keeps prior-year exports separate and includes expenses on fiscal boundaries", () => {
    const state = createSeed(),
      expense = state.expenses[0];
    state.transactions = [];
    state.payments = [];
    state.lines = [];
    state.expenses = [
      {
        ...expense,
        id: "previous",
        date: "2025-03-31",
        amountCents: 100,
        status: "recorded",
        massId: null,
      },
      {
        ...expense,
        id: "first",
        date: "2025-04-01",
        amountCents: 200,
        status: "recorded",
        massId: null,
      },
      {
        ...expense,
        id: "last",
        date: "2026-03-31",
        amountCents: 300,
        status: "recorded",
        massId: null,
      },
      {
        ...expense,
        id: "next",
        date: "2026-04-01",
        amountCents: 400,
        status: "recorded",
        massId: null,
      },
    ];
    const tables = reportTables(
      state,
      { ...annualRange(2025, 4), massId: null, type: "year-end" },
      true,
    );
    expect(tables.Expenses.map((row) => row["Expense ID"])).toEqual([
      "first",
      "last",
    ]);
    expect(
      tables.Summary.find((row) => row.Metric === "Expenses (cents)")?.Value,
    ).toBe(500);
    expect(state.expenses).toHaveLength(4);
  });
  it("provides current route guidance for administration, family payment and single-save expenses", () => {
    expect(guideForPath("/settings/users")?.title).toBe(
      "Managing authorized access",
    );
    expect(guideForPath("/settings/rates/schedules")?.title).toBe(
      "Maintaining rates and categories",
    );
    expect(guideForPath("/settings/categories")?.title).toBe(
      "Maintaining rates and categories",
    );
    expect(guideForPath("/masses/example")?.title).toBe(
      "Using the finance desk",
    );
    expect(guideForPath("/masses/example/review")?.title).toBe(
      "Reconciling a Mass",
    );
    expect(guideForPath("/expenses/new")?.steps.join(" ")).toContain(
      "Save Expense once",
    );
  });
});
