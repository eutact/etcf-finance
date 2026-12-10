import Papa from "papaparse";
import type { FinanceState } from "../domain/models";
import {
  rangeSummary,
  summarize,
  registrationBalance,
  categoryName,
} from "../domain/selectors";
import { timestampLabel, dateLabel } from "../domain/dates";
import { money } from "../domain/money";
export interface ReportScope {
  from: string;
  to: string;
  massId: string | null;
  type: "monthly" | "mass" | "expenses" | "collections" | "year-end";
  categoryId?: string;
  method?: string;
  status?: string;
  vendor?: string;
}
export type ExportRow = Record<string, string | number | boolean | null>;
export function safeCell(
  value: string | number | boolean | null,
): string | number | boolean | null {
  if (typeof value === "string") {
    let index = 0;
    while (
      index < value.length &&
      (value.charCodeAt(index) <= 32 || /\s/u.test(value[index]))
    )
      index++;
    if (["=", "+", "-", "@"].includes(value[index])) return "'" + value;
  }
  return value;
}
export function reportState(
  state: FinanceState,
  scope: ReportScope,
): FinanceState {
  let transactions = state.transactions.filter(
      (t) =>
        (!scope.massId || t.massId === scope.massId) &&
        (scope.type === "mass" || (t.date >= scope.from && t.date <= scope.to)),
    ),
    expenses = state.expenses.filter(
      (e) =>
        (!scope.massId || e.massId === scope.massId) &&
        (scope.type === "mass" || (e.date >= scope.from && e.date <= scope.to)),
    );
  if (scope.type === "expenses") {
    expenses = expenses.filter(
      (e) =>
        (!scope.categoryId || e.categoryId === scope.categoryId) &&
        (!scope.method || e.method === scope.method) &&
        (!scope.vendor ||
          e.vendor.toLowerCase().includes(scope.vendor.toLowerCase())),
    );
  }
  if (scope.type === "collections") {
    transactions = transactions.filter(
      (t) =>
        (!scope.categoryId ||
          state.lines.some(
            (l) =>
              l.transactionId === t.id && l.categoryId === scope.categoryId,
          )) &&
        (!scope.method ||
          state.payments.some(
            (p) => p.transactionId === t.id && p.method === scope.method,
          )) &&
        (!scope.status ||
          (!!t.registrationId &&
            registrationBalance(
              state,
              state.registrations.find((r) => r.id === t.registrationId)!,
            ).status === scope.status)),
    );
  }
  const selectedMasses = state.masses.filter((m) =>
      scope.massId
        ? m.id === scope.massId
        : m.date >= scope.from && m.date <= scope.to,
    ),
    ids = new Set(selectedMasses.map((m) => m.id));
  return {
    ...state,
    transactions,
    expenses,
    registrations: state.registrations.filter((r) => ids.has(r.massId)),
  };
}
export function reportSummary(state: FinanceState, scope: ReportScope) {
  const filtered = reportState(state, scope),
    result = scope.massId
      ? summarize(filtered, [scope.massId])
      : rangeSummary(filtered, scope.from, scope.to),
    balances = result.registrations.map((r) => registrationBalance(state, r));
  return {
    ...result,
    outstanding: balances.reduce((a, b) => a + b.outstanding, 0),
    paid: balances.filter((b) => b.status === "Paid" || b.status === "Waived")
      .length,
    partial: balances.filter((b) => b.status === "Partial").length,
    unpaid: balances.filter((b) => b.status === "Unpaid").length,
  };
}
export function monthlyBreakdown(state: FinanceState, scope: ReportScope) {
  const rows: {
    month: string;
    revenue: number;
    spent: number;
    net: number;
    families: number;
    paid: number;
  }[] = [];
  if (scope.type !== "year-end") return rows;
  let month = scope.from.slice(0, 7);
  for (let i = 0; i < 12 && month <= scope.to.slice(0, 7); i++) {
    const start = month + "-01",
      next = new Date(start + "T12:00:00Z");
    next.setUTCMonth(next.getUTCMonth() + 1);
    const end = new Date(next.getTime() - 86400000).toISOString().slice(0, 10);
    const summary = reportSummary(state, {
      ...scope,
      type: "monthly",
      from: start,
      to: end,
    });
    rows.push({
      month,
      revenue: summary.revenue,
      spent: summary.spent,
      net: summary.net,
      families: summary.families,
      paid: summary.paid,
    });
    month = next.toISOString().slice(0, 7);
  }
  return rows;
}
export function reportTables(
  state: FinanceState,
  scope: ReportScope,
  detailed: boolean,
): Record<string, ExportRow[]> {
  const filtered = reportState(state, scope),
    summary = reportSummary(state, scope),
    massIds = new Set(
      state.masses
        .filter((m) =>
          scope.massId
            ? m.id === scope.massId
            : (m.date >= scope.from && m.date <= scope.to) ||
              filtered.transactions.some((t) => t.massId === m.id) ||
              filtered.expenses.some((e) => e.massId === m.id),
        )
        .map((m) => m.id),
    ),
    txIds = new Set(filtered.transactions.map((t) => t.id)),
    expenseIds = new Set(filtered.expenses.map((e) => e.id));
  const tables: Record<string, ExportRow[]> = {
    Summary: [
      { Metric: "Period from", Value: scope.from },
      { Metric: "Period to", Value: scope.to },
      { Metric: "Currency", Value: "CAD" },
      { Metric: "Collections (cents)", Value: summary.revenue },
      { Metric: "Collections (CAD)", Value: summary.revenue / 100 },
      { Metric: "Expenses (cents)", Value: summary.spent },
      { Metric: "Expenses (CAD)", Value: summary.spent / 100 },
      { Metric: "Net (cents)", Value: summary.net },
      { Metric: "Net (CAD)", Value: summary.net / 100 },
      { Metric: "Registered families", Value: summary.families },
      { Metric: "Families paid", Value: summary.paid },
      { Metric: "Not yet paid", Value: summary.unpaid + summary.partial },
      { Metric: "Registered attendees", Value: summary.people },
      { Metric: "Outstanding offerings (cents)", Value: summary.outstanding },
    ],
    PaymentMethods: Object.entries(summary.byMethod).map(([method, cents]) => ({
      "Payment method": method,
      "Amount (cents)": cents,
      "Amount (CAD)": cents / 100,
    })),
    Categories: state.categories
      .filter((c) => c.type === "revenue")
      .map((c) => ({
        Category: c.name,
        "Amount (cents)": summary.lines
          .filter((l) => l.categoryId === c.id)
          .reduce((a, l) => a + l.amountCents, 0),
      })),
    ExpenseCategories: state.categories
      .filter((c) => c.type === "expense")
      .map((c) => ({
        Category: c.name,
        "Amount (cents)": summary.expenses
          .filter((e) => e.categoryId === c.id)
          .reduce((a, e) => a + e.amountCents, 0),
      })),
    Masses: state.masses
      .filter((m) => massIds.has(m.id))
      .map((m) => ({
        "Mass ID": m.id,
        Title: m.title,
        Date: m.date,
        Status: m.status,
        Location: m.location,
        "Rate schedule ID": m.scheduleId,
        "Opening cash (cents)": m.openingCashCents,
      })),
  };
  if (scope.type === "year-end")
    tables.MonthlySummary = monthlyBreakdown(state, scope).map((row) => ({
      Month: row.month,
      "Collections (CAD)": row.revenue / 100,
      "Expenses (CAD)": row.spent / 100,
      "Net (CAD)": row.net / 100,
      "Families registered": row.families,
      "Families paid": row.paid,
    }));
  if (detailed) {
    tables.Collections = filtered.transactions.map((t) => ({
      "Transaction ID": t.id,
      Reference: t.number,
      "Mass ID": t.massId,
      "Registration ID": t.registrationId,
      Date: t.date,
      Status: t.status,
      "Void reason": t.voidReason,
      Notes: t.notes,
      "Created at": t.createdAt,
      "Created by": t.createdBy,
    }));
    tables.LineItems = state.lines
      .filter((l) => txIds.has(l.transactionId))
      .map((l) => ({
        "Line ID": l.id,
        "Transaction ID": l.transactionId,
        Category: categoryName(state, l.categoryId),
        Quantity: l.quantity,
        "Unit price (cents)": l.unitCents,
        "Amount (cents)": l.amountCents,
        "Amount (CAD)": l.amountCents / 100,
        Calculation: l.expression,
        "Override reason": l.overrideReason,
      }));
    tables.Payments = state.payments
      .filter((p) => txIds.has(p.transactionId))
      .map((p) => ({
        "Payment ID": p.id,
        "Transaction ID": p.transactionId,
        Method: p.method,
        "Amount (cents)": p.amountCents,
        "Amount (CAD)": p.amountCents / 100,
        Reference: p.reference,
      }));
    tables.Registrations = state.registrations
      .filter(
        (r) =>
          filtered.registrations.some((selected) => selected.id === r.id) ||
          filtered.transactions.some((t) => t.registrationId === r.id),
      )
      .map((r) => ({
        "Registration ID": r.id,
        "Mass ID": r.massId,
        Name: r.name,
        Email: r.email,
        Phone: r.phone,
        Adults: r.adults,
        "Children above 5": r.children,
        "Total people": r.adults + r.children,
        "Mass intention": r.intention,
        "Reading interest": r.interest,
        "Suggested offering (cents)": r.expectedCents,
        "Received (cents)": registrationBalance(state, r).received,
        "Payment status": registrationBalance(state, r).status,
        "Waiver reason": r.waiverReason,
        "Raw source row ID": r.rawRowId,
      }));
    tables.Expenses = filtered.expenses.map((e) => ({
      "Expense ID": e.id,
      Reference: e.number,
      Date: e.date,
      "Mass ID": e.massId,
      Vendor: e.vendor,
      Description: e.description,
      Category: categoryName(state, e.categoryId),
      "Total (cents)": e.amountCents,
      "Total (CAD)": e.amountCents / 100,
      "Included tax (cents)": e.taxCents,
      "Payment method": e.method,
      "Invoice number": e.invoiceNumber,
      Status: e.status,
      Notes: e.notes,
    }));
    tables.InvoiceMetadata = state.attachments
      .filter((a) => expenseIds.has(a.expenseId))
      .map((a) => ({
        "Attachment ID": a.id,
        "Expense ID": a.expenseId,
        Filename: a.filename,
        "Private storage path": a.path,
        "MIME type": a.mime,
        "Size (bytes)": a.size,
        "SHA-256": a.hash,
        "Uploaded at": a.createdAt,
        "Uploaded by": a.createdBy,
      }));
    tables.RatesUsed = state.masses
      .filter((m) => massIds.has(m.id))
      .flatMap((m) =>
        m.rates.map((r) => ({
          "Mass ID": m.id,
          Mass: m.title,
          Category: categoryName(state, r.categoryId),
          "Unit price (cents)": r.unitCents,
          "Unit basis": r.basis,
        })),
      );
    tables.Reconciliations = state.reconciliations
      .filter((r) => massIds.has(r.massId))
      .flatMap((r) =>
        Object.keys(r.totals).map((method) => ({
          "Mass ID": r.massId,
          "Reconciliation ID": r.id,
          Method: method,
          "Expected (cents)": r.totals[method as keyof typeof r.totals],
          "Verified (cents)": r.verified[method as keyof typeof r.verified],
          "Overall difference (cents)": r.differenceCents,
          Notes: r.notes,
          "Closed at": r.createdAt,
          "Reopened at": r.reopenedAt,
        })),
      );
    tables.ImportBatches = state.imports
      .filter((b) => massIds.has(b.massId))
      .map((b) => ({
        "Import ID": b.id,
        "Mass ID": b.massId,
        Source: b.source,
        Imported: b.imported,
        Skipped: b.skipped,
        "Needs review": b.review,
        "Imported at": b.createdAt,
      }));
    tables.RawImports = state.importRows
      .filter((r) =>
        state.imports.some((b) => b.id === r.batchId && massIds.has(b.massId)),
      )
      .map((r) => ({
        "Row ID": r.id,
        "Batch ID": r.batchId,
        "Source row": r.rowNumber,
        Fingerprint: r.fingerprint,
        Status: r.status,
        "Raw values (JSON)": JSON.stringify(r.raw),
      }));
  }
  return Object.fromEntries(
    Object.entries(tables).map(([name, rows]) => [
      name,
      rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [key, safeCell(value)]),
        ),
      ),
    ]),
  );
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function csvBlob(rows: ExportRow[]): Blob {
  return new Blob(["\uFEFF", Papa.unparse(rows)], {
    type: "text/csv;charset=utf-8",
  });
}
export async function workbookBlob(
  tables: Record<string, ExportRow[]>,
): Promise<Blob> {
  const XLSX = await import("xlsx"),
    book = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(tables)) {
    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet["!cols"] = Object.keys(rows[0] || {}).map((key) => ({
      wch: Math.min(48, Math.max(16, key.length + 2)),
    }));
    XLSX.utils.book_append_sheet(book, sheet, name.slice(0, 31));
  }
  const bytes = XLSX.write(book, { bookType: "xlsx", type: "array" });
  return new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
export async function pdfBlob(
  state: FinanceState,
  scope: ReportScope,
): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF(),
    summary = reportSummary(state, scope);
  const logo = new Uint8Array(
    await (await fetch("/brand/etcf-logo.png")).arrayBuffer(),
  );
  doc.addImage(logo, "PNG", 14, 12, 18, 17.6);
  doc.setTextColor(33, 28, 95);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("EDMONTON TAMIL CATHOLIC FAMILY", 38, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Internal committee report · CAD", 38, 25);
  doc.setFontSize(20);
  doc.text(
    scope.type === "year-end"
      ? "Year-end financial summary"
      : scope.type === "expenses"
        ? "Expense report"
        : scope.type === "collections"
          ? "Collection report"
          : scope.type === "mass"
            ? "Mass financial report"
            : `${dateLabel(scope.from, "MMMM yyyy")} financial report`,
    14,
    44,
  );
  doc.setFontSize(10);
  doc.text(`${scope.from} to ${scope.to}`, 14, 53);
  const mass = state.masses.find((m) => m.id === scope.massId);
  let tableStart = 60;
  if (mass) {
    const titleLines = doc.splitTextToSize(mass.title, 180);
    doc.text(titleLines, 14, 60);
    tableStart = 60 + titleLines.length * 5 + 4;
  }
  const base = {
    theme: "striped" as const,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [33, 28, 95] as [number, number, number] },
    margin: { left: 14, right: 14, top: 18, bottom: 22 },
  };
  autoTable(doc, {
    ...base,
    startY: tableStart,
    head: [["Summary", "CAD / count"]],
    body: [
      ["Total collections", money(summary.revenue)],
      ["Total recorded expenses", money(summary.spent)],
      ["Net balance", money(summary.net)],
      ["Registered families", String(summary.families)],
      ["Families paid", String(summary.paid)],
      ["Not yet paid", String(summary.unpaid + summary.partial)],
      ["Registered attendees", String(summary.people)],
      ["Mass intentions", String(summary.intentions)],
      ["Outstanding offerings", money(summary.outstanding)],
    ],
  });
  const y = () =>
    ((doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY || 70) + 10;
  autoTable(doc, {
    ...base,
    startY: y(),
    head: [["Revenue category", "Amount (CAD)"]],
    body: state.categories
      .filter((c) => c.type === "revenue")
      .map((c) => [
        c.name,
        money(
          summary.lines
            .filter((l) => l.categoryId === c.id)
            .reduce((a, l) => a + l.amountCents, 0),
        ),
      ]),
  });
  autoTable(doc, {
    ...base,
    startY: y(),
    head: [["Payment method", "Amount (CAD)"]],
    body: Object.entries(summary.byMethod).map(([method, cents]) => [
      method,
      money(cents),
    ]),
  });
  autoTable(doc, {
    ...base,
    startY: y(),
    head: [["Expense category", "Amount (CAD)"]],
    body: state.categories
      .filter((c) => c.type === "expense")
      .map((c) => [
        c.name,
        money(
          summary.expenses
            .filter((e) => e.categoryId === c.id)
            .reduce((total, e) => total + e.amountCents, 0),
        ),
      ])
      .filter((row) => row[1] !== money(0)),
  });
  if (scope.type === "year-end")
    autoTable(doc, {
      ...base,
      startY: y(),
      head: [["Month", "Collections", "Expenses", "Net"]],
      body: monthlyBreakdown(state, scope).map((row) => [
        row.month,
        money(row.revenue),
        money(row.spent),
        money(row.net),
      ]),
    });
  if (summary.expenses.length)
    autoTable(doc, {
      ...base,
      startY: y(),
      head: [["Date", "Vendor", "Category", "Total (CAD)"]],
      body: summary.expenses.map((e) => [
        e.date,
        e.vendor,
        categoryName(state, e.categoryId),
        money(e.amountCents),
      ]),
    });
  const reconciliations = state.reconciliations.filter(
    (r) =>
      !r.reopenedAt &&
      (!scope.massId || r.massId === scope.massId) &&
      state.masses.some(
        (m) => m.id === r.massId && m.date >= scope.from && m.date <= scope.to,
      ),
  );
  if (reconciliations.length)
    autoTable(doc, {
      ...base,
      startY: y(),
      head: [["Mass period", "Reconciliation difference", "Notes"]],
      body: reconciliations.map((r) => [
        state.masses.find((m) => m.id === r.massId)?.title || "Mass",
        money(r.differenceCents),
        r.notes,
      ]),
    });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setDrawColor(220);
    doc.line(14, 280, 196, 280);
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text(
      `Generated by ETCF Finance · ${timestampLabel(new Date().toISOString())}`,
      14,
      286,
    );
    doc.text(`Page ${page} of ${pages}`, 196, 286, { align: "right" });
  }
  return doc.output("blob");
}
