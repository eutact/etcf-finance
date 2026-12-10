import { useMemo, useState } from "react";
import { Search, History, ShieldCheck } from "lucide-react";
import type { AuditEntry } from "../domain/models";
import type { ColumnDef } from "@tanstack/react-table";
import { useFinance } from "../app/context";
import { timestampLabel } from "../domain/dates";
import { PageHeader, Panel, Table, Button, Drawer } from "../components/ui";
export function Audit() {
  const { state } = useFinance(),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<AuditEntry | null>(null);
  const data = useMemo(
    () =>
      state.audit
        .filter((a) =>
          `${a.actorName} ${a.action} ${a.entity} ${a.reason}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) => b.at.localeCompare(a.at)),
    [state.audit, search],
  );
  const columns: ColumnDef<AuditEntry, unknown>[] = [
    {
      accessorKey: "at",
      header: "Timestamp",
      cell: ({ row }) => timestampLabel(row.original.at),
    },
    { accessorKey: "actorName", header: "User" },
    { accessorKey: "action", header: "Action" },
    { accessorKey: "entity", header: "Record type" },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => row.original.reason || "—",
    },
    {
      id: "view",
      header: "Details",
      cell: ({ row }) => (
        <Button variant="quiet" onClick={() => setSelected(row.original)}>
          View changes
        </Button>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="A history you can rely on."
        description="Who changed what, when and why. Financial history cannot be edited or deleted here."
      />
      <Panel>
        <div className="filter-bar">
          <label className="search-input flex-1">
            <Search size={16} />
            <input
              aria-label="Search audit log"
              placeholder="Search user, action, record or reason…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <span className="muted small">
            <History size={15} />
            {state.audit.length} recorded events
          </span>
        </div>
        <Table data={data} columns={columns} />
      </Panel>
      <div className="audit-assurance">
        <ShieldCheck size={16} />
        Audit entries are append-only. Production timestamps and actor
        identities are assigned by PostgreSQL.
      </div>
      {selected && (
        <Drawer title={selected.action} onClose={() => setSelected(null)}>
          <div className="definition-list">
            <div>
              <span>By</span>
              <strong>{selected.actorName}</strong>
            </div>
            <div>
              <span>When</span>
              <strong>{timestampLabel(selected.at)}</strong>
            </div>
            <div>
              <span>Record ID</span>
              <code>{selected.entityId}</code>
            </div>
          </div>
          {selected.reason && <p className="audit-reason">{selected.reason}</p>}
          <h3 className="code-heading">Before</h3>
          <pre className="audit-json">
            {JSON.stringify(selected.before, null, 2)}
          </pre>
          <h3 className="code-heading">After</h3>
          <pre className="audit-json">
            {JSON.stringify(selected.after, null, 2)}
          </pre>
        </Drawer>
      )}
    </>
  );
}
