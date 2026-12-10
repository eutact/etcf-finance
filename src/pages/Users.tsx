import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import type { AuthorizedUser, Role } from "../domain/models";
import type { ColumnDef } from "@tanstack/react-table";
import { useFinance, errorMessage } from "../app/context";
import { timestampLabel } from "../domain/dates";
import {
  PageHeader,
  Panel,
  Button,
  Table,
  Status,
  Drawer,
  Field,
  ErrorNotice,
} from "../components/ui";
export function Users() {
  const { state } = useFinance(),
    [editing, setEditing] = useState<AuthorizedUser | null | undefined>();
  const columns: ColumnDef<AuthorizedUser, unknown>[] = [
    {
      accessorKey: "name",
      header: "User",
      cell: ({ row }) => (
        <span className="record-name">
          {row.original.name}
          <small>{row.original.email}</small>
        </span>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => (
        <span className="role-label">{row.original.role}</span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <Status value={row.original.active ? "active" : "inactive"} />
      ),
    },
    {
      accessorKey: "canReopen",
      header: "Reopen permission",
      cell: ({ row }) =>
        row.original.role === "admin"
          ? "Administrator"
          : row.original.canReopen
            ? "Explicitly allowed"
            : "Not granted",
    },
    {
      id: "lastLogin",
      header: "Last login",
      cell: ({ row }) =>
        row.original.lastLogin
          ? timestampLabel(row.original.lastLogin)
          : "No recorded login",
    },
    {
      id: "actions",
      header: "Action",
      cell: ({ row }) => (
        <Button variant="quiet" onClick={() => setEditing(row.original)}>
          Manage access
        </Button>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="People & permissions"
        description="An ETCF-domain email is only the first step. Each person must be explicitly authorized."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus size={16} />
            Authorize user
          </Button>
        }
      />
      <Panel>
        <Table data={state.users} columns={columns} />
      </Panel>
      <div className="audit-assurance">
        <ShieldCheck size={17} />
        Roles are checked in the repository and, in production, in PostgreSQL.
        User-editable profile metadata never grants access.
      </div>
      {editing !== undefined && (
        <UserForm
          key={editing?.id || "new"}
          user={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
function UserForm({
  user,
  onClose,
}: {
  user: AuthorizedUser | null;
  onClose: () => void;
}) {
  const { state, execute, busy, notify } = useFinance(),
    [name, setName] = useState(user?.name || ""),
    [email, setEmail] = useState(user?.email || ""),
    [role, setRole] = useState<Role>(user?.role || "viewer"),
    [active, setActive] = useState(user?.active ?? true),
    [reopen, setReopen] = useState(user?.canReopen || false),
    [error, setError] = useState("");
  const lastAdmin =
    user?.role === "admin" &&
    user.active &&
    state.users.filter((u) => u.active && u.role === "admin").length === 1;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await execute({
        type: "saveUser",
        data: {
          id: user?.id || crypto.randomUUID(),
          name,
          email,
          role,
          active,
          canReopen: role === "manager" && reopen,
          lastLogin: user?.lastLogin || null,
        },
      });
      notify("User authorization updated. No invitation email has been sent.");
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Drawer
      title={user ? "Manage user access" : "Authorize an ETCF user"}
      onClose={onClose}
    >
      <form className="stack-form" onSubmit={submit}>
        {error && <ErrorNotice message={error} />}
        <Field label="Name">
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field
          label="ETCF email"
          help="authorize-user"
          hint="Must end exactly with @edmontontamilcatholics.ca"
        >
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Role" help="roles">
          <select
            value={role}
            disabled={lastAdmin}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="viewer">Viewer · read-only</option>
            <option value="manager">Manager · finance operations</option>
            <option value="admin">Admin · full administration</option>
          </select>
        </Field>
        <label className="checkbox-label">
          <input
            type="checkbox"
            disabled={lastAdmin}
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Active authorization
        </label>
        {role === "manager" && (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={reopen}
              onChange={(e) => setReopen(e.target.checked)}
            />
            Explicitly allow reopening closed Masses
          </label>
        )}
        {lastAdmin && (
          <p className="warning-note">
            This is the final active administrator. Authorize another
            administrator before changing this role or deactivating it.
          </p>
        )}
        <Button type="submit" disabled={busy}>
          Save authorization
        </Button>
        <p className="muted small">
          This adds the person to the allowlist. They sign in with their
          existing ETCF Google Workspace account; no public registration or
          password is created here.
        </p>
      </form>
    </Drawer>
  );
}
