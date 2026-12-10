import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Eye, FileText } from "lucide-react";
import type { Attachment } from "../domain/models";
import type { ColumnDef } from "@tanstack/react-table";
import { useFinance } from "../app/context";
import { money } from "../domain/money";
import { dateLabel } from "../domain/dates";
import { categoryName } from "../domain/selectors";
import { PageHeader, Panel, Table, Button } from "../components/ui";
import { ReceiptViewer } from "../components/Attachments";
export function Invoices() {
  const { state } = useFinance(),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState("all"),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [view, setView] = useState<Attachment | null>(null);
  const data = useMemo(
    () =>
      state.attachments.filter((a) => {
        const e = state.expenses.find((e) => e.id === a.expenseId);
        return (
          e &&
          (category === "all" || e.categoryId === category) &&
          (!from || e.date >= from) &&
          (!to || e.date <= to) &&
          `${e.vendor} ${a.filename} ${e.invoiceNumber} ${e.amountCents / 100}`
            .toLowerCase()
            .includes(search.toLowerCase())
        );
      }),
    [state.attachments, state.expenses, search, category, from, to],
  );
  const columns: ColumnDef<Attachment, unknown>[] = [
    {
      accessorKey: "filename",
      header: "Document",
      cell: ({ row }) => (
        <span className="file-name">
          <FileText size={19} />
          <span>
            {row.original.filename}
            <small>{(row.original.size / 1024).toFixed(1)} KB</small>
          </span>
        </span>
      ),
    },
    {
      id: "vendor",
      header: "Vendor",
      cell: ({ row }) => {
        const e = state.expenses.find((e) => e.id === row.original.expenseId);
        return (
          <Link
            className="text-link"
            to={`/expenses/${row.original.expenseId}`}
          >
            {e?.vendor}
          </Link>
        );
      },
    },
    {
      id: "date",
      header: "Date",
      cell: ({ row }) =>
        dateLabel(
          state.expenses.find((e) => e.id === row.original.expenseId)!.date,
        ),
    },
    {
      id: "category",
      header: "Category",
      cell: ({ row }) =>
        categoryName(
          state,
          state.expenses.find((e) => e.id === row.original.expenseId)!
            .categoryId,
        ),
    },
    {
      id: "amount",
      header: "Expense total",
      cell: ({ row }) => (
        <strong className="numeric">
          {money(
            state.expenses.find((e) => e.id === row.original.expenseId)!
              .amountCents,
          )}
        </strong>
      ),
    },
    {
      id: "view",
      header: "Action",
      cell: ({ row }) => (
        <Button variant="secondary" onClick={() => setView(row.original)}>
          <Eye size={15} />
          View / download
        </Button>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Supporting documents"
        title="Invoices & receipts"
        description="Private files, linked to the expenses they support."
      />
      <Panel>
        <div className="filter-bar">
          <label className="search-input flex-1">
            <Search size={17} />
            <input
              aria-label="Search invoices"
              value={search}
              placeholder="Vendor, invoice, filename or amount…"
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Invoice category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {state.categories
              .filter((c) => c.type === "expense")
              .map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
          <input
            type="date"
            aria-label="Invoice from date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <input
            type="date"
            aria-label="Invoice to date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <Table
          data={data}
          columns={columns}
          empty="Add an expense, then attach a private receipt or try the demo receipt."
        />
      </Panel>
      {view && (
        <ReceiptViewer attachment={view} onClose={() => setView(null)} />
      )}
    </>
  );
}
