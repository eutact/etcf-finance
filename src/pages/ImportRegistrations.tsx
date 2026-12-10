import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  Link2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import type { MassPeriod, PreviewRow } from "../domain/models";
import {
  autoMap,
  previewRegistrations,
  readRegistrationFile,
  tableFromMatrix,
  sampleMatrix,
  fieldLabels,
  importFields,
  type ColumnMapping,
  type SourceTable,
} from "../domain/importing";
import { confidentMapping } from "../domain/import-mappings";
import { useFinance, errorMessage, mode } from "../app/context";
import { repositories } from "../repositories";
import { Button, Field, Panel, ErrorNotice } from "../components/ui";
export function ImportRegistrations({ mass }: { mass: MassPeriod }) {
  const { state, user, execute, notify } = useFinance(),
    [step, setStep] = useState<"source" | "mapping" | "preview" | "done">(
      "source",
    ),
    [table, setTable] = useState<SourceTable | null>(null),
    [mapping, setMapping] = useState<ColumnMapping>(autoMap([])),
    [preview, setPreview] = useState<PreviewRow[]>([]),
    [url, setUrl] = useState(""),
    [tab, setTab] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [imported, setImported] = useState(0);
  const accept = async (source: SourceTable) => {
    setError("");
    setNotice("");
    setTable(source);
    const detected = autoMap(source.headers);
    let remembered;
    try {
      remembered = await repositories.importMappings.read(source.headers, user);
    } catch {
      setNotice(
        "Saved column matches could not be loaded. Please check the matches this time.",
      );
      setMapping(detected);
      setStep("mapping");
      return;
    }
    const matches = remembered.mapping || detected;
    setMapping(matches);
    if (
      remembered.mapping ||
      (!remembered.hasSaved && confidentMapping(source.headers))
    ) {
      setPreview(await previewRegistrations(source, matches, state, mass.id));
      setNotice(
        remembered.mapping
          ? "Your saved column matches were applied."
          : "The Google Form columns were recognized automatically.",
      );
      setStep("preview");
    } else {
      setNotice(
        remembered.hasSaved
          ? "The columns have changed. Check the matches once; they will be remembered after import."
          : "Check the column matches before importing.",
      );
      setStep("mapping");
    }
  };
  const file = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      await accept(await readRegistrationFile(f));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const sheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await accept(await repositories.sheets.read(url, tab));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const review = async () => {
    if (!table) return;
    setBusy(true);
    try {
      setPreview(await previewRegistrations(table, mapping, state, mass.id));
      setStep("preview");
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const count = preview.filter((r) => !r.skip && !r.errors.length).length;
  const confirm = async () => {
    if (!table || busy) return;
    setBusy(true);
    setError("");
    try {
      const updated = await execute({
        type: "import",
        massId: mass.id,
        source: table.source,
        rows: preview,
      });
      const batch = [...updated.imports]
        .filter(
          (b) =>
            b.massId === mass.id &&
            !state.imports.some((old) => old.id === b.id),
        )
        .at(-1);
      setImported(batch?.imported || 0);
      try {
        await repositories.importMappings.save(table.headers, mapping, user);
      } catch {
        setNotice(
          "Families were imported successfully, but the column matches could not be remembered. You can check them again on the next import.",
        );
      }
      setStep("done");
      notify(`${batch?.imported || 0} families imported.`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="simple-import">
      <div className="subpage-heading">
        <div>
          <h2>Import registrations</h2>
          <p>
            Paste your Sheet link or upload the form responses. Check the
            preview, then import.
          </p>
        </div>
        <a
          href="/samples/registrations-demo.csv"
          download
          className="text-link"
        >
          Sample CSV
        </a>
      </div>
      {error && <ErrorNotice message={error} />}{" "}
      {notice && (
        <p className="import-note" role="status">
          {notice}
        </p>
      )}
      {step === "source" && (
        <div className="import-source-grid">
          <Panel title="Paste Google Sheet link">
            <form className="stack-form import-sheet-form" onSubmit={sheet}>
              <Field label="Google Sheet link" help="private-sheet">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/…"
                  required
                />
              </Field>
              <details className="quick-more">
                <summary>Choose a specific tab (optional)</summary>
                <Field label="Sheet tab">
                  <input value={tab} onChange={(e) => setTab(e.target.value)} />
                </Field>
              </details>
              <Button type="submit" disabled={busy}>
                <Link2 size={16} />
                {busy ? "Reading…" : "Preview registrations"}
              </Button>
              {mode === "demo" && (
                <p className="small muted">
                  Private Sheets require production configuration. Use a file or
                  the fictional sample in this local demo.
                </p>
              )}
            </form>
          </Panel>
          <Panel title="Upload CSV / Excel">
            <div className="simple-file-import">
              <label className="file-drop">
                <Upload size={27} />
                <strong>Choose a CSV or Excel file</strong>
                <span>Up to 10 MB · 5,000 rows</span>
                <input
                  type="file"
                  aria-label="Registration file"
                  accept=".csv,.xlsx"
                  disabled={busy}
                  onChange={(e) => void file(e.target.files?.[0])}
                />
              </label>
              {mode === "demo" && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await accept(
                        tableFromMatrix(
                          sampleMatrix,
                          "Fictional sample registrations",
                        ),
                      );
                    } catch (e) {
                      setError(errorMessage(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <FileSpreadsheet size={16} />
                  Use sample registrations
                </Button>
              )}
            </div>
          </Panel>
        </div>
      )}
      {step === "mapping" && table && (
        <Panel
          title="Check the column matches"
          description="This step is only needed for a new or changed format."
        >
          <div className="mapping-grid">
            {importFields.map((field) => (
              <Field label={fieldLabels[field]} key={field}>
                <select
                  value={mapping[field]}
                  onChange={(e) =>
                    setMapping((current) => ({
                      ...current,
                      [field]: e.target.value,
                    }))
                  }
                >
                  <option value="">Not included</option>
                  {table.headers.map((header) => (
                    <option key={header}>{header}</option>
                  ))}
                </select>
              </Field>
            ))}
          </div>
          <div className="form-actions">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setStep("source")}
            >
              Back
            </Button>
            <Button disabled={busy} onClick={review}>
              Preview registrations <ArrowRight size={16} />
            </Button>
          </div>
        </Panel>
      )}
      {step === "preview" && (
        <Panel
          title={`${preview.length} registrations found`}
          description={`${count} ready to import. Duplicates and invalid rows are skipped unless reviewed.`}
        >
          <div className="import-preview-list">
            {preview.map((row, i) => (
              <article className="import-preview-row" key={row.rowNumber}>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    disabled={!!row.errors.length || busy}
                    checked={!row.skip}
                    onChange={(e) =>
                      setPreview((rows) =>
                        rows.map((r, index) =>
                          index === i ? { ...r, skip: !e.target.checked } : r,
                        ),
                      )
                    }
                  />
                  <span>
                    <strong>{row.name || `Row ${row.rowNumber}`}</strong>
                    <small>
                      {row.adults} adults · {row.children} children ·{" "}
                      {row.email}
                    </small>
                  </span>
                </label>
                <div>
                  {row.errors.length ? (
                    <p className="field-error">{row.errors.join("; ")}</p>
                  ) : row.duplicate ? (
                    <span className="warning-note">
                      Possible duplicate — check before including
                    </span>
                  ) : (
                    <span className="muted small">Ready</span>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="form-actions">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setStep("mapping")}
            >
              Adjust columns
            </Button>
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => setStep("source")}
            >
              Choose another source
            </Button>
            <Button disabled={busy || count === 0} onClick={confirm}>
              {busy
                ? "Importing…"
                : `Import ${count} ${count === 1 ? "Family" : "Families"}`}
              <ArrowRight size={16} />
            </Button>
          </div>
        </Panel>
      )}
      {step === "done" && (
        <Panel>
          <div className="import-complete">
            <CheckCircle2 size={38} />
            <h2>{imported} families imported</h2>
            <p>The family list is ready for payments.</p>
            <Link className="button primary" to={`/masses/${mass.id}`}>
              Open family list <ArrowRight size={17} />
            </Link>
            <Button
              variant="quiet"
              onClick={() => {
                setStep("source");
                setNotice("");
              }}
            >
              Import another file
            </Button>
          </div>
        </Panel>
      )}
      <Link className="back-link" to={`/masses/${mass.id}`}>
        <ArrowLeft size={15} />
        Back to families
      </Link>
    </section>
  );
}
