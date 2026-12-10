import { Link } from "react-router-dom";
import { useFinance, mode } from "../app/context";
import { build, release } from "../app/release";
import { can } from "../domain/permissions";
import { dateLabel, timestampLabel } from "../domain/dates";
import { PageHeader, Panel } from "../components/ui";

export function About() {
  const { user } = useFinance();
  return (
    <div className="about-page">
      <PageHeader
        title="About this application"
        description="ETCF Finance helps the Edmonton Tamil Catholic Family manage monthly Mass registrations, collections, expenses and financial reports."
      />
      <Panel title="ETCF Finance">
        <dl className="about-facts">
          <div>
            <dt>Version</dt>
            <dd>{release.version}</dd>
          </div>
          <div>
            <dt>Release notes updated</dt>
            <dd>{dateLabel(release.date)}</dd>
          </div>
          <div>
            <dt>Workspace</dt>
            <dd>
              {mode === "demo"
                ? "Local training demo · fictional records"
                : "Private organization workspace"}
            </dd>
          </div>
          <div>
            <dt>Currency and time</dt>
            <dd>CAD · America/Edmonton</dd>
          </div>
        </dl>
        <p>
          Record payments, photograph receipts on a supported mobile device, and
          export reports for committee review and your tax preparer.
        </p>
        <p>
          {mode === "demo"
            ? "Demo records and files stay in this browser. Use fictional information while learning."
            : "Authorized accounts share records and receipt files through the organization’s configured production services."}
        </p>
        <Link className="text-link" to="/help">
          Open Help & FAQs
        </Link>
      </Panel>
      <Panel
        title={`What’s new in ${release.version}`}
        description={release.title}
      >
        <ul>
          {release.improvements.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h3>Bug fixes</h3>
        <ul>
          {release.fixes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Panel>
      <Panel title="Records and reports">
        <p>
          Records can cover multiple financial years, including the previous
          two. Closing or archiving a Mass keeps its history. Reports are
          generated from the saved ledger when you request them; keep approved
          year-end exports and original receipts in your organization’s archive.
        </p>
        <p>
          Monthly and annual exports are available as PDF, Excel and CSV. Select
          the calendar year or your configured financial year for tax
          preparation. Detailed workbooks include receipt metadata; original
          receipt files remain separate. The application does not file tax
          returns or issue official charitable tax receipts.
        </p>
        <Link className="text-link" to="/reports/year-end">
          Open annual reports
        </Link>
      </Panel>
      {can(user, "admin") && (
        <Panel
          title="Developer information"
          description="Build and source information for administrators and maintainers."
        >
          <dl className="about-facts">
            <div>
              <dt>Application stack</dt>
              <dd>React · TypeScript · Vite · Tailwind CSS</dd>
            </div>
            <div>
              <dt>Production services</dt>
              <dd>
                Supabase PostgreSQL, Google OAuth and private receipt storage;
                Vercel server functions; read-only Google Sheets integration.
              </dd>
            </div>
            <div>
              <dt>Build generated</dt>
              <dd>{timestampLabel(build.builtAt)}</dd>
            </div>
            <div>
              <dt>Source commit</dt>
              <dd>
                <code>
                  {build.commit ||
                    "Unavailable · no Git metadata in this checkout"}
                </code>
              </dd>
            </div>
            <div>
              <dt>Local changes at build</dt>
              <dd>
                {build.uncommitted === null
                  ? "Unavailable"
                  : build.uncommitted
                    ? "Uncommitted changes present"
                    : "Clean checkout"}
              </dd>
            </div>
          </dl>
          <h3>Recent commit messages</h3>
          {build.commits.length ? (
            <ul className="commit-history">
              {build.commits.map((commit) => (
                <li key={commit.hash}>
                  <code>{commit.hash.slice(0, 12)}</code> {commit.subject}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No commit history was available when this build was created. Build
              from the Git repository to include actual commit messages.
            </p>
          )}
          <p className="small muted">
            This panel is shown to Admin users. Build metadata is included in
            client assets and must contain no secrets or personal information.
          </p>
        </Panel>
      )}
    </div>
  );
}
