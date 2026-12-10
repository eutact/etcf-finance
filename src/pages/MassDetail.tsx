import { useState } from "react";
import {
  Link,
  NavLink,
  useParams,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  UserPlus,
  FileBarChart,
  LockKeyhole,
} from "lucide-react";
import { useFinance, errorMessage } from "../app/context";
import { can } from "../domain/permissions";
import { summarize } from "../domain/selectors";
import { money } from "../domain/money";
import { dateLabel } from "../domain/dates";
import {
  PageHeader,
  Metric,
  Button,
  Field,
  Empty,
  ErrorNotice,
} from "../components/ui";
import { Attendees } from "./Attendees";
import { ImportRegistrations } from "./ImportRegistrations";
import { Expenses } from "./Expenses";
import { Reconciliation } from "./Reconciliation";
export function MassDetail() {
  const { massId } = useParams(),
    location = useLocation(),
    navigate = useNavigate(),
    { state, user, execute, busy, notify } = useFinance(),
    [walkIn, setWalkIn] = useState(false),
    [notes, setNotes] = useState<string | null>(null),
    [error, setError] = useState(""),
    [archiveReason, setArchiveReason] = useState("");
  const mass = state.masses.find((m) => m.id === massId);
  if (!mass)
    return (
      <Empty
        title="Mass not found"
        description="Choose an available month from Monthly Masses."
        action={
          <Link className="button" to="/masses">
            Monthly Masses
          </Link>
        }
      />
    );
  const summary = summarize(state, [mass.id]),
    segment = location.pathname.split("/").at(-1),
    tab =
      segment === "import"
        ? "import"
        : segment === "expenses"
          ? "expenses"
          : ["review", "reconciliation"].includes(segment || "")
            ? "review"
            : "families",
    editable =
      can(user, "write") && !["closed", "archived"].includes(mass.status);
  const saveNotes = async () => {
    try {
      await execute({
        type: "updateMass",
        id: mass.id,
        title: mass.title,
        date: mass.date,
        location: mass.location,
        notes: notes ?? mass.notes,
        status: mass.status as "open" | "draft" | "reconciliation",
      });
      notify("Mass notes saved.");
      setNotes(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <Link className="back-link" to="/masses">
        <ArrowLeft size={16} />
        Monthly Masses
      </Link>
      <PageHeader
        title={mass.title}
        description={dateLabel(mass.date, "EEEE, MMMM d, yyyy")}
        actions={
          <>
            {editable && (
              <>
                <Link
                  className="button secondary"
                  to={`/masses/${mass.id}/import`}
                >
                  <Upload size={17} />
                  Import Sheet
                </Link>
                <Button
                  onClick={() => {
                    navigate(`/masses/${mass.id}`);
                    setWalkIn(true);
                  }}
                >
                  <UserPlus size={17} />
                  Add Walk-In Family
                </Button>
              </>
            )}
            <Link className="button secondary" to={`/reports?mass=${mass.id}`}>
              <FileBarChart size={17} />
              Report
            </Link>
          </>
        }
      />
      <div className="metrics-grid">
        <Metric label="Collection" value={money(summary.revenue)} accent />
        <Metric label="Expenses" value={money(summary.spent)} />
        <Metric label="Net" value={money(summary.net)} />
        <Metric
          label="Families paid"
          value={`${summary.paid} / ${summary.families}`}
        />
      </div>
      {!editable && ["closed", "archived"].includes(mass.status) && (
        <p className="read-only-note">
          <LockKeyhole size={16} />
          This Mass is {mass.status}. Records remain available for review.
        </p>
      )}
      <nav className="tabs" aria-label="Mass sections">
        <NavLink end to={`/masses/${mass.id}`}>
          Families
        </NavLink>
        <NavLink to={`/masses/${mass.id}/expenses`}>Expenses</NavLink>
        {tab === "import" && (
          <span className="active">Import registrations</span>
        )}
        {tab === "review" && <span className="active">Period review</span>}
      </nav>
      {error && <ErrorNotice message={error} />}
      {tab === "families" && (
        <Attendees
          key={mass.id}
          mass={mass}
          walkIn={walkIn}
          onWalkInClose={() => setWalkIn(false)}
        />
      )}
      {tab === "import" &&
        (editable ? (
          <ImportRegistrations key={mass.id} mass={mass} />
        ) : (
          <Empty
            title="This Mass is read-only"
            description="Importing requires Manager or Admin access to an open Mass."
          />
        ))}
      {tab === "expenses" && <Expenses massId={mass.id} embedded />}
      {tab === "review" && <Reconciliation key={mass.id} mass={mass} />}
      <details className="month-options">
        <summary>Month options</summary>
        <div>
          <p className="small muted">
            Reports and day-to-day payments do not require a reconciliation or
            closing step.
          </p>
          {editable ? (
            <>
              <Field label="Mass notes (optional)">
                <textarea
                  rows={3}
                  value={notes ?? mass.notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <Button
                variant="secondary"
                disabled={busy || notes === null}
                onClick={saveNotes}
              >
                Save notes
              </Button>
            </>
          ) : (
            mass.notes && <p>{mass.notes}</p>
          )}
          <Link className="text-link" to={`/masses/${mass.id}/review`}>
            {mass.status === "closed"
              ? "Review / reopen this period"
              : "Review & close period (optional)"}
          </Link>
          {mass.status === "closed" && can(user, "admin") && (
            <div className="archive-period">
              <p>
                Archiving keeps history and makes this period permanently
                read-only.
              </p>
              <Field label="Reason for archiving">
                <input
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                />
              </Field>
              <Button
                variant="danger"
                disabled={busy || archiveReason.trim().length < 3}
                onClick={async () => {
                  try {
                    await execute({
                      type: "archiveMass",
                      massId: mass.id,
                      reason: archiveReason,
                    });
                    notify("Mass archived.");
                  } catch (e) {
                    setError(errorMessage(e));
                  }
                }}
              >
                Archive period
              </Button>
            </div>
          )}
        </div>
      </details>
    </>
  );
}
