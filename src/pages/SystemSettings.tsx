import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Save, Database, Sheet, ShieldCheck, RotateCcw } from "lucide-react";
import { useFinance, useAuth, mode, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { calculateCents, amountText } from "../domain/money";
import { repositories } from "../repositories";
import { DemoFinanceRepository } from "../repositories/demo";
import {
  PageHeader,
  Panel,
  Field,
  Button,
  Status,
  ErrorNotice,
} from "../components/ui";
export function SystemSettings() {
  const { state, user, execute, busy, notify } = useFinance(),
    { logout } = useAuth(),
    [organization, setOrganization] = useState(state.settings.organization),
    [fiscal, setFiscal] = useState(state.settings.fiscalStartMonth),
    [category, setCategory] = useState(state.settings.defaultCategoryId),
    [difference, setDifference] = useState(
      amountText(state.settings.materialDifferenceCents),
    ),
    [confirm, setConfirm] = useState(""),
    [error, setError] = useState("");
  const integration = useQuery({
    queryKey: ["integration-status", user.id],
    queryFn: () => repositories.integrations.status(),
    enabled: mode === "production",
  });
  const status = (key: "supabase" | "googleSheets" | "resend") =>
    mode === "demo"
      ? "Not configured"
      : integration.isPending
        ? "Checking…"
        : integration.isError
          ? "Unable to verify"
          : integration.data?.[key]
            ? key === "googleSheets"
              ? "Configured"
              : "Connected"
            : "Not configured";
  const admin = can(user, "admin");
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await execute({
        type: "saveSettings",
        data: {
          ...state.settings,
          organization,
          fiscalStartMonth: fiscal,
          defaultCategoryId: category,
          materialDifferenceCents: calculateCents(difference),
        },
      });
      notify("Organization settings saved.");
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const reset = async () => {
    try {
      if (confirm !== "RESET DEMO" || !admin || mode !== "demo") return;
      if (repositories.finance instanceof DemoFinanceRepository) {
        await repositories.finance.reset();
        await logout();
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="A workspace that fits ETCF."
        description="Organization preferences, financial defaults and integration readiness."
      />
      {error && <ErrorNotice message={error} />}
      <Panel
        title="Organization & finance"
        description={
          admin
            ? "Changes apply to future operations; existing rate snapshots stay fixed."
            : "Organization settings are read-only for your role."
        }
      >
        <form onSubmit={save}>
          <div className="form-grid">
            <Field label="Organization name" className="span-2">
              <input
                disabled={!admin}
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
            </Field>
            <Field label="Currency">
              <input readOnly value="CAD · Canadian dollar" />
            </Field>
            <Field label="Timezone">
              <input readOnly value="America/Edmonton" />
            </Field>
            <Field label="Financial year starts in" help="fiscal-year">
              <select
                disabled={!admin}
                value={fiscal}
                onChange={(e) => setFiscal(Number(e.target.value))}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Intl.DateTimeFormat("en-CA", {
                      month: "long",
                      timeZone: "UTC",
                    }).format(new Date(Date.UTC(2026, i, 1)))}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Default collection category">
              <select
                disabled={!admin}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {state.categories
                  .filter((c) => c.type === "revenue" && c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field
              label="Material difference threshold (CAD)"
              help="reconciliation-difference"
              hint="Reconciliation requires a reason when any individual method differs by at least this amount."
            >
              <input
                disabled={!admin}
                value={difference}
                onChange={(e) => setDifference(e.target.value)}
              />
            </Field>
            <div className="form-explainer">
              <strong>Organization logo</strong>
              <p>
                The approved ETCF logo is bundled with this application and used
                on reports.
              </p>
              <img
                className="settings-logo"
                src="/brand/etcf-logo.png"
                alt="ETCF organization logo"
              />
            </div>
          </div>
          {admin && (
            <div className="form-actions">
              <Button type="submit" disabled={busy}>
                <Save size={16} />
                Save settings
              </Button>
            </div>
          )}
        </form>
      </Panel>
      <Panel
        title="Integrations"
        description="External credentials are not required for the local demonstration."
      >
        <div className="integration-list">
          {[
            {
              icon: Database,
              name: "Supabase",
              description:
                "PostgreSQL, organization authentication and private file storage.",
              status: status("supabase"),
            },
            {
              icon: Sheet,
              name: "Google Sheets",
              description:
                "Server credentials configured. Sheet sharing and access are checked when you preview an import.",
              status: status("googleSheets"),
            },
          ].map((item) => (
            <div key={item.name}>
              <span className="integration-icon">
                <item.icon size={23} />
              </span>
              <span>
                <strong>{item.name}</strong>
                <small>{item.description}</small>
              </span>
              <Status value={item.status} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Access & privacy">
        <div className="audit-assurance">
          <ShieldCheck size={19} />
          <p>
            Closed authorization, exact ETCF-domain matching, role checks and
            private receipt storage are built into the production architecture.
            Local demo storage is for fictional records only.
          </p>
        </div>
        {admin && (
          <Link className="text-link" to="/settings/users">
            Manage authorized users
          </Link>
        )}
      </Panel>
      {mode === "demo" && admin && (
        <Panel
          title="Reset local demonstration"
          description="Replaces fictional data and removes locally uploaded demo receipts. This action is unavailable in production."
        >
          <div className="reset-demo">
            <Field label="Type RESET DEMO to confirm" help="demo-mode">
              <input
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
            <Button
              variant="danger"
              disabled={confirm !== "RESET DEMO"}
              onClick={reset}
            >
              <RotateCcw size={15} />
              Reset demo data
            </Button>
          </div>
        </Panel>
      )}
    </>
  );
}
