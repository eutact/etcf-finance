import { describe, it, expect } from "vitest";
import {
  autoMap,
  previewRegistrations,
  sampleMatrix,
  tableFromMatrix,
} from "../../src/domain/importing";
import { createSeed, demoUsers } from "../../src/repositories/seed";
import { executeCommand } from "../../src/domain/engine";
import { googleSheetId } from "../../src/domain/validation";
import {
  safeCell,
  reportTables,
  csvBlob,
  workbookBlob,
} from "../../src/services/exporting";
import { safeFilename, validateAttachment } from "../../src/services/files";
import { publicKeyAllowed } from "../../src/app/config";
describe("registration source safety", () => {
  it("maps the supplied form structure, separates combined contact information and preserves raw values", async () => {
    const state = createSeed(),
      mass = state.masses.find((m) => m.status === "open")!,
      table = tableFromMatrix(sampleMatrix, "Fictional sample"),
      mapping = autoMap(table.headers);
    expect(mapping.children).toBe("Number of kids above age 5");
    const rows = await previewRegistrations(table, mapping, state, mass.id);
    expect(rows[0]).toMatchObject({
      name: "Sample Family",
      phone: "780-555-0142",
      adults: 2,
      children: 3,
      skip: false,
    });
    expect(rows[0].raw["Name and Contact Number"]).toBe(
      "Sample Family 780-555-0142",
    );
    const updated = executeCommand(state, demoUsers.manager, {
      type: "import",
      massId: mass.id,
      source: table.source,
      rows,
    });
    const registration = updated.registrations.find(
      (r) => r.rawRowId === updated.importRows[0].id,
    )!;
    expect(registration.expectedCents).toBe(7500);
    const corrected = executeCommand(updated, demoUsers.manager, {
      type: "saveRegistration",
      id: registration.id,
      massId: mass.id,
      data: { ...registration, name: "Corrected fictional family" },
      reason: "Correct spelling",
    });
    expect(corrected.importRows[0].raw).toEqual(rows[0].raw);
  });
  it("flags duplicates and invalid counts before committing", async () => {
    const state = createSeed(),
      mass = state.masses.at(-1)!,
      matrix = [
        sampleMatrix[0],
        sampleMatrix[1],
        sampleMatrix[1],
        [...sampleMatrix[2]],
      ];
    matrix[3][3] = "unknown";
    const table = tableFromMatrix(matrix, "sample"),
      rows = await previewRegistrations(
        table,
        autoMap(table.headers),
        state,
        mass.id,
      );
    expect(rows[1].duplicate).toBe(true);
    expect(rows[1].skip).toBe(true);
    expect(rows[2].errors.length).toBeGreaterThan(0);
    expect(rows[2].skip).toBe(true);
  });
  it("makes repeated imports idempotent without deleting original rows", async () => {
    let state = createSeed();
    const mass = state.masses.at(-1)!,
      table = tableFromMatrix(sampleMatrix, "sample");
    const rows = await previewRegistrations(
      table,
      autoMap(table.headers),
      state,
      mass.id,
    );
    state = executeCommand(state, demoUsers.manager, {
      type: "import",
      massId: mass.id,
      source: "sample",
      rows,
    });
    const count = state.registrations.length;
    const again = await previewRegistrations(
      table,
      autoMap(table.headers),
      state,
      mass.id,
    );
    state = executeCommand(state, demoUsers.manager, {
      type: "import",
      massId: mass.id,
      source: "sample",
      rows: again,
    });
    expect(state.registrations).toHaveLength(count);
    expect(state.imports.at(-1)?.skipped).toBe(3);
    expect(state.importRows).toHaveLength(6);
  });
  it.each([
    "http://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz/edit",
    "https://docs.google.com.evil.example/spreadsheets/d/abcdefghijklmnopqrstuvwxyz",
    "https://example.com/",
    "https://docs.google.com@evil.example/spreadsheets/d/abcdefghijklmnopqrstuvwxyz",
    "https://docs.google.com:444/spreadsheets/d/abcdefghijklmnopqrstuvwxyz",
  ])("rejects an unsafe sheet source %s", (url) =>
    expect(() => googleSheetId(url)).toThrow(),
  );
  it("only extracts a safe spreadsheet ID", () =>
    expect(
      googleSheetId(
        "https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz012345/edit#gid=0",
      ),
    ).toBe("abcdefghijklmnopqrstuvwxyz012345"));
});
describe("exports and file safety", () => {
  it.each(['=HYPERLINK("bad")', "+cmd", "-2+cmd", "@SUM(1)", " \t=bad"])(
    "escapes spreadsheet formulas in %s",
    (value) => expect(safeCell(value)).toBe("'" + value),
  );
  it("preserves legitimate numeric amounts, including negative net balances", () => {
    expect(safeCell(-123.45)).toBe(-123.45);
    expect(safeCell(100)).toBe(100);
    expect(safeCell("A family")).toBe("A family");
  });
  it("excludes private registration data from committee summaries", () => {
    const tables = reportTables(
      createSeed(),
      { from: "2026-01-01", to: "2026-12-31", massId: null, type: "year-end" },
      false,
    );
    expect(tables.Registrations).toBeUndefined();
    expect(JSON.stringify(tables)).not.toContain("@example.invalid");
  });
  it("exports structured detailed workbooks and exact-cent columns", async () => {
    const tables = reportTables(
      createSeed(),
      { from: "2026-01-01", to: "2026-12-31", massId: null, type: "year-end" },
      true,
    );
    expect(Object.keys(tables)).toEqual(
      expect.arrayContaining([
        "Summary",
        "Collections",
        "LineItems",
        "Payments",
        "Expenses",
        "Masses",
        "Registrations",
        "InvoiceMetadata",
        "RatesUsed",
        "Reconciliations",
        "RawImports",
      ]),
    );
    const XLSX = await import("xlsx"),
      workbook = XLSX.read(await (await workbookBlob(tables)).arrayBuffer());
    expect(workbook.SheetNames).toContain("RatesUsed");
    expect(
      await csvBlob([{ Name: safeCell("=bad"), Cents: -1500 }]).text(),
    ).toContain("'=bad");
  });
  it("sanitizes filenames and rejects spoofed or oversized receipts", async () => {
    expect(safeFilename("../../unsafe/receipt <script>.pdf")).toBe(
      "receipt__script_.pdf",
    );
    await expect(
      validateAttachment(
        new File(["<svg>bad</svg>"], "fake.png", { type: "image/png" }),
      ),
    ).rejects.toThrow(/genuine/);
    await expect(
      validateAttachment(
        new File(["%PDF-1.4\ndemo"], "demo.pdf", { type: "application/pdf" }),
      ),
    ).resolves.toBeUndefined();
  });
  it("rejects privileged Supabase keys in browser configuration", () => {
    expect(publicKeyAllowed("sb_secret_danger")).toBe(false);
    expect(publicKeyAllowed("sb_publishable_public")).toBe(true);
    const key =
      "header." + btoa(JSON.stringify({ role: "service_role" })) + ".signature";
    expect(publicKeyAllowed(key)).toBe(false);
  });
});
