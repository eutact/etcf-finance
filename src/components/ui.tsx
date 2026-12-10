import { InlineHelp } from "./Help";
import type { HelpId } from "../help/content";
import {
  useLayoutEffect,
  useId,
  useRef,
  useState,
  isValidElement,
  cloneElement,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  X,
  Inbox,
  AlertCircle,
} from "lucide-react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
}) {
  return (
    <button type={type} className={`button ${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
export function Field({
  label,
  error,
  hint,
  help,
  children,
  className = "",
}: {
  label: string;
  error?: string;
  hint?: string;
  help?: HelpId;
  children: ReactNode;
  className?: string;
}) {
  const generated = useId();
  const child = isValidElement<{
    id?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
    "aria-details"?: string;
  }>(children)
    ? children
    : null;
  const id = child?.props.id || generated;
  const description =
    [hint ? id + "-hint" : "", error ? id + "-error" : ""]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {child
        ? cloneElement(child, {
            id,
            "aria-describedby": description,
            "aria-invalid": !!error,
            "aria-details": help ? id + "-help" : child.props["aria-details"],
          })
        : children}
      {hint && <small id={id + "-hint"}>{hint}</small>}
      {help && (
        <InlineHelp id={id + "-help"} help={help} label={`Help for ${label}`} />
      )}
      {error && (
        <span id={id + "-error"} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
export function Status({ value }: { value: string }) {
  const kind = ["Paid", "closed", "recorded", "active", "Reconciled"].includes(
    value,
  )
    ? "success"
    : ["Partial", "reconciliation", "draft", "Needs review"].includes(value)
      ? "warning"
      : ["Unpaid", "Not Paid", "void", "archived", "inactive"].includes(value)
        ? "muted"
        : "info";
  return (
    <span className={`status ${kind}`}>
      <span aria-hidden="true" />
      {value[0]?.toUpperCase() + value.slice(1)}
    </span>
  );
}
export function Empty({
  title = "Nothing here yet",
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Inbox size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="error-notice" role="alert">
      <AlertCircle size={18} />
      <p>{message}</p>
    </div>
  );
}
export function Panel({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || actions) && (
        <div className="panel-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
export function Drawer({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current,
      previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="drawer-heading">
        <h2 id={id}>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close panel"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      <div className="drawer-body">{children}</div>
    </dialog>
  );
}
export function Table<T>({
  data,
  columns,
  empty = "No records match these filters.",
  pageSize = 10,
  onRowClick,
}: {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  empty?: string;
  pageSize?: number;
  onRowClick?: (record: T) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });
  if (!data.length)
    return <Empty title="No matching records" description={empty} />;
  return (
    <>
      <div className="table-scroll table-desktop">
        <table className="data-table">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={
                      header.column.getIsSorted() === "asc"
                        ? "ascending"
                        : header.column.getIsSorted() === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        className="table-sort"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        <ArrowUpDown size={12} />
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={onRowClick ? "clickable" : undefined}
                onClick={(event) => {
                  if (
                    onRowClick &&
                    !(event.target as HTMLElement).closest(
                      "button,a,input,select,textarea",
                    )
                  )
                    onRowClick(row.original);
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="record-cards">
        {table.getRowModel().rows.map((row) => (
          <article
            className={`record-card ${onRowClick ? "clickable" : ""}`}
            key={row.id}
            onClick={(event) => {
              if (
                onRowClick &&
                !(event.target as HTMLElement).closest(
                  "button,a,input,select,textarea",
                )
              )
                onRowClick(row.original);
            }}
          >
            {row.getVisibleCells().map((cell) => (
              <div className="record-field" key={cell.id}>
                <span>
                  {typeof cell.column.columnDef.header === "string"
                    ? cell.column.columnDef.header
                    : cell.column.id}
                </span>
                <div>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
      <div className="table-pagination">
        <span>
          {data.length} record{data.length === 1 ? "" : "s"} · Page{" "}
          {table.getState().pagination.pageIndex + 1} of{" "}
          {Math.max(1, table.getPageCount())}
        </span>
        <div>
          <button
            className="icon-button"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
export function Metric({
  label,
  value,
  detail,
  accent = false,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  accent?: boolean;
}) {
  return (
    <div className={`metric ${accent ? "metric-accent" : ""}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      {detail && <span>{detail}</span>}
    </div>
  );
}
