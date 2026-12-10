import { useState } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import {
  Download,
  Printer,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { format, endOfMonth, parseISO } from "date-fns";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import {
  today,
  dateLabel,
  annualRange,
  financialYearStart,
} from "../domain/dates";
import { dateSchema } from "../domain/validation";
import {
  reportTables,
  workbookBlob,
  pdfBlob,
  csvBlob,
  downloadBlob,
  type ReportScope,
} from "../services/exporting";
import { ReportDocument } from "../components/ReportDocument";
import {
  PageHeader,
  Panel,
  Button,
  Field,
  ErrorNotice,
} from "../components/ui";
export function Reports() {
  const { state, user, execute, notify } = useFinance(),
    [params] = useSearchParams(),
    location = useLocation(),
    yearEnd = location.pathname.endsWith("year-end"),
    print = location.pathname.endsWith("print"),
    [basis, setBasis] = useState(
      params.get("basis") === "calendar" ? "calendar" : "financial",
    ),
    [year, setYear] = useState(
      String(
        financialYearStart(
          today(),
          params.get("basis") === "calendar"
            ? 1
            : state.settings.fiscalStartMonth,
        ),
      ),
    ),
    [type, setType] = useState<ReportScope["type"]>(
      yearEnd
        ? "year-end"
        : ["monthly", "mass", "expenses", "collections", "year-end"].includes(
              params.get("type") || "",
            )
          ? (params.get("type") as ReportScope["type"])
          : params.get("mass")
            ? "mass"
            : "monthly",
    ),
    [from, setFrom] = useState(
      params.get("from") || today().slice(0, 7) + "-01",
    ),
    [to, setTo] = useState(
      params.get("to") || format(endOfMonth(parseISO(today())), "yyyy-MM-dd"),
    ),
    [massId, setMassId] = useState(params.get("mass") || ""),
    [category, setCategory] = useState(params.get("category") || ""),
    [method, setMethod] = useState(params.get("method") || ""),
    [status, setStatus] = useState(params.get("status") || ""),
    [vendor, setVendor] = useState(params.get("vendor") || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const month = basis === "calendar" ? 1 : state.settings.fiscalStartMonth,
    { from: yearFrom, to: yearTo } = annualRange(Number(year), month),
    currentYear = financialYearStart(today(), month);
  const mass = state.masses.find((m) => m.id === massId);
  const scope: ReportScope = {
    from: yearEnd ? yearFrom : mass && type === "mass" ? mass.date : from,
    to: yearEnd ? yearTo : mass && type === "mass" ? mass.date : to,
    massId: massId || null,
    type: yearEnd ? "year-end" : type,
    categoryId: category || undefined,
    method: method || undefined,
    status: status || undefined,
    vendor: vendor || undefined,
  };
  const detailed = can(user, "write"),
    filename = `ETCF-${scope.type}-${scope.from}-to-${scope.to}`;
  const exportReport = async (kind: "pdf" | "xlsx" | "csv") => {
    setBusy(true);
    setError("");
    try {
      dateSchema.parse(scope.from);
      dateSchema.parse(scope.to);
      if (scope.from > scope.to)
        throw new Error(
          "The report start date must not be after its end date.",
        );
      const tables = reportTables(state, scope, detailed);
      const blob =
        kind === "pdf"
          ? await pdfBlob(state, scope)
          : kind === "xlsx"
            ? await workbookBlob(tables)
            : csvBlob(
                type === "expenses" && detailed
                  ? tables.Expenses
                  : type === "collections" && detailed
                    ? tables.Collections
                    : tables.Summary,
              );
      await execute({
        type: "export",
        entity: yearEnd ? "financial-year" : "report",
        entityId: massId || scope.from,
        format: kind,
      });
      downloadBlob(blob, `${filename}.${kind}`);
      notify(
        `${kind.toUpperCase()} report generated. ${detailed && kind === "xlsx" ? "Detailed workbook includes private records." : "Committee summary excludes personal registration details."}`,
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const printUrl =
    "/reports/print?" +
    new URLSearchParams({
      from: scope.from,
      to: scope.to,
      type: scope.type,
      ...(scope.massId ? { mass: scope.massId } : {}),
      ...(category ? { category } : {}),
      ...(method ? { method } : {}),
      ...(status ? { status } : {}),
      ...(vendor ? { vendor } : {}),
    }).toString();
  return (
    <>
      <PageHeader
        eyebrow="Reporting"
        title={yearEnd ? "Year-end report" : print ? "Print report" : "Reports"}
        description={
          yearEnd
            ? "A durable, structured record of the financial year."
            : "Committee-ready summaries, with detailed exports available to finance personnel."
        }
        actions={
          print ? (
            <Button onClick={() => window.print()}>
              <Printer size={17} />
              Print / save PDF
            </Button>
          ) : (
            <>
              <Link className="button secondary" to="/reports/year-end">
                Export Year
              </Link>
              <Link className="button secondary" to={printUrl}>
                <Printer size={17} />
                Print layout
              </Link>
            </>
          )
        }
      />
      {error && <ErrorNotice message={error} />}
      {!print && (
        <Panel>
          {!yearEnd && (
            <div className="basic-report-controls">
              {scope.type === "mass" && mass ? (
                <p>
                  <strong>{mass.title}</strong>
                  <span>All payments and expenses linked to this Mass.</span>
                </p>
              ) : (
                <Field label="Report month">
                  <select
                    value={from.slice(0, 7)}
                    onChange={(e) => {
                      setFrom(e.target.value + "-01");
                      setTo(
                        format(
                          endOfMonth(parseISO(e.target.value + "-01")),
                          "yyyy-MM-dd",
                        ),
                      );
                      setMassId("");
                      setType("monthly");
                    }}
                  >
                    {[
                      ...new Set([
                        today().slice(0, 7),
                        ...state.masses.map((m) => m.date.slice(0, 7)),
                        ...state.transactions.map((t) => t.date.slice(0, 7)),
                        ...state.expenses.map((e) => e.date.slice(0, 7)),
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
                </Field>
              )}
            </div>
          )}
          <details className="report-options" open={yearEnd}>
            <summary>
              {yearEnd ? "Financial year options" : "More report options"}
            </summary>
            <div className="report-filters">
              {yearEnd ? (
                <>
                  <Field label="Year basis" help="annual-reports">
                    <select
                      value={basis}
                      onChange={(e) => {
                        setBasis(e.target.value);
                        setYear(
                          String(
                            financialYearStart(
                              today(),
                              e.target.value === "calendar"
                                ? 1
                                : state.settings.fiscalStartMonth,
                            ),
                          ),
                        );
                      }}
                    >
                      <option value="financial">
                        Financial / tax reporting year
                      </option>
                      <option value="calendar">
                        Calendar year · January to December
                      </option>
                    </select>
                  </Field>
                  <Field
                    label={
                      basis === "calendar"
                        ? "Calendar year"
                        : "Financial year starting"
                    }
                    help="year-end"
                  >
                    <select
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                    >
                      {[
                        ...new Set([
                          today().slice(0, 4),
                          String(currentYear),
                          String(currentYear - 1),
                          String(currentYear - 2),
                          ...state.masses.map((m) => m.date.slice(0, 4)),
                          ...state.transactions.map((t) => t.date.slice(0, 4)),
                          ...state.expenses.map((e) => e.date.slice(0, 4)),
                          ...state.masses.map((m) =>
                            String(financialYearStart(m.date, month)),
                          ),
                          ...state.transactions.map((t) =>
                            String(financialYearStart(t.date, month)),
                          ),
                          ...state.expenses.map((e) =>
                            String(financialYearStart(e.date, month)),
                          ),
                        ]),
                      ]
                        .sort()
                        .reverse()
                        .map((y) => (
                          <option key={y}>{y}</option>
                        ))}
                    </select>
                  </Field>
                </>
              ) : (
                <Field label="Report type" help="report-dates">
                  <select
                    value={type}
                    onChange={(e) => {
                      setType(e.target.value as ReportScope["type"]);
                      setCategory("");
                      setMethod("");
                      setStatus("");
                    }}
                  >
                    <option value="monthly">Monthly finance report</option>
                    <option value="mass">Mass-level report</option>
                    <option value="expenses">Expense report</option>
                    <option value="collections">Collection report</option>
                  </select>
                </Field>
              )}
              <Field label="Mass period" help="report-dates">
                <select
                  value={massId}
                  onChange={(e) => setMassId(e.target.value)}
                >
                  <option value="">All Mass periods</option>
                  {[...state.masses]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((m) => (
                      <option value={m.id} key={m.id}>
                        {m.title} · {dateLabel(m.date)}
                      </option>
                    ))}
                </select>
              </Field>
              {!yearEnd && type !== "mass" && (
                <>
                  <Field label="From date">
                    <input
                      type="date"
                      value={from}
                      max={to}
                      onChange={(e) => setFrom(e.target.value || today())}
                    />
                  </Field>
                  <Field label="To date">
                    <input
                      type="date"
                      value={to}
                      min={from}
                      onChange={(e) => setTo(e.target.value || today())}
                    />
                  </Field>
                </>
              )}
              {["expenses", "collections"].includes(type) && (
                <>
                  <Field label="Category">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">All categories</option>
                      {state.categories
                        .filter(
                          (c) =>
                            c.type ===
                            (type === "expenses" ? "expense" : "revenue"),
                        )
                        .map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Payment method">
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                    >
                      <option value="">All methods</option>
                      {[
                        "Cash",
                        "Interac e-Transfer",
                        "Cheque",
                        "Card",
                        "Other",
                      ].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </Field>
                  {type === "expenses" ? (
                    <Field label="Vendor">
                      <input
                        value={vendor}
                        onChange={(e) => setVendor(e.target.value)}
                      />
                    </Field>
                  ) : (
                    <Field label="Offering status">
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        <option value="">All statuses</option>
                        {["Paid", "Partial", "Unpaid", "Waived"].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </Field>
                  )}
                </>
              )}
            </div>
          </details>
          <div className="export-actions">
            <Button disabled={busy} onClick={() => exportReport("pdf")}>
              <FileText size={17} />
              Download PDF
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => exportReport("xlsx")}
            >
              <FileSpreadsheet size={17} />
              {detailed ? "Export Excel" : "Export summary Excel"}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => exportReport("csv")}
            >
              <Download size={17} />
              Export CSV
            </Button>
          </div>
          <p className="export-privacy">
            <ShieldCheck size={15} />
            {detailed
              ? "Detailed workbooks contain private registrations and invoice metadata. Share only with authorized people."
              : "Viewer exports contain aggregate financial summaries, not personal registration details."}
          </p>
          {yearEnd && (
            <p className="muted small">
              Year scope: {yearFrom} to {yearTo}. Detailed workbooks include
              collections, line items, payments, expenses, Masses,
              registrations, import snapshots, rate snapshots, reconciliations
              and invoice metadata. Receipt binaries remain in private storage.
              Keep approved exports and original receipts in the organization’s
              archive; an export is not a database or receipt-file backup.
            </p>
          )}
        </Panel>
      )}
      <ReportDocument state={state} scope={scope} />
    </>
  );
}
