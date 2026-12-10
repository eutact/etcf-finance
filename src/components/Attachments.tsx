import { useEffect, useState, lazy, Suspense } from "react";
import { FileText, Upload, Download, Eye, FilePlus2 } from "lucide-react";
import type { Attachment, Expense } from "../domain/models";
import { useFinance, errorMessage, mode } from "../app/context";
import { repositories } from "../repositories";
import { can } from "../domain/permissions";
import { fileHash, validateAttachment } from "../services/files";
import { Button, Panel, Drawer, Field, ErrorNotice, Empty } from "./ui";
const PdfPreview = lazy(() => import("./PdfPreview"));
export function ReceiptViewer({
  attachment,
  onClose,
}: {
  attachment: Attachment;
  onClose: () => void;
}) {
  const { user } = useFinance(),
    [url, setUrl] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      resource = "";
    void repositories.storage
      .url(attachment, user)
      .then((value) => {
        resource = value;
        if (active) setUrl(value);
      })
      .catch((e) => setError(errorMessage(e)));
    return () => {
      active = false;
      if (resource.startsWith("blob:")) URL.revokeObjectURL(resource);
    };
  }, [attachment, user]);
  return (
    <Drawer title={attachment.filename} onClose={onClose}>
      {error && <ErrorNotice message={error} />}
      {url ? (
        <>
          <div className="receipt-preview">
            {attachment.mime.startsWith("image/") ? (
              <img src={url} alt={`Receipt ${attachment.filename}`} />
            ) : (
              <Suspense fallback={<p role="status">Opening PDF preview…</p>}>
                <PdfPreview url={url} />
              </Suspense>
            )}
          </div>
          <a
            className="button primary"
            href={url}
            download={attachment.filename}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download size={17} />
            Download original
          </a>
          <p className="muted small">
            Private document. Production links expire after 60 seconds; reopen
            the preview to renew access.
          </p>
        </>
      ) : (
        !error && <p role="status">Opening private receipt…</p>
      )}
    </Drawer>
  );
}
export function Attachments({
  expense,
  allowUpload = true,
}: {
  expense: Expense;
  allowUpload?: boolean;
}) {
  const { state, user, execute, notify } = useFinance(),
    [selected, setSelected] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [duplicate, setDuplicate] = useState(false),
    [view, setView] = useState<Attachment | null>(null);
  const mass = state.masses.find((m) => m.id === expense.massId),
    editable =
      can(user, "write") &&
      expense.status !== "void" &&
      (!mass || !["closed", "archived"].includes(mass.status));
  const attachments = state.attachments.filter(
    (a) => a.expenseId === expense.id,
  );
  const choose = async (file: File | undefined) => {
    setError("");
    setSelected(null);
    setDuplicate(false);
    if (file) {
      try {
        await validateAttachment(file);
        const hash = await fileHash(file);
        setSelected(file);
        setDuplicate(state.attachments.some((a) => a.hash === hash));
      } catch (error) {
        setError(errorMessage(error));
      }
    }
  };
  const upload = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    let uploaded: Omit<Attachment, "createdBy" | "createdAt"> | null = null;
    try {
      uploaded = await repositories.storage.upload(selected, expense.id, user);
      await execute({ type: "attach", data: uploaded });
      setSelected(null);
      setDuplicate(false);
      notify("Receipt attached privately and recorded in audit history.");
    } catch (e) {
      if (uploaded)
        await repositories.storage.remove(uploaded.path, user).catch(() => {});
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const demo = async () => {
    const response = await fetch("/samples/demo-receipt.pdf");
    if (!response.ok) {
      setError("The sample receipt could not be loaded.");
      return;
    }
    await choose(
      new File([await response.blob()], "Demo-Community-Kitchen.pdf", {
        type: "application/pdf",
      }),
    );
  };
  return (
    <Panel
      title="Invoices & receipts"
      description="Private supporting documents for this expense."
    >
      {error && <ErrorNotice message={error} />}
      {attachments.length ? (
        <div className="attachment-list">
          {attachments.map((a) => (
            <div key={a.id}>
              <FileText size={23} />
              <span>
                <strong>{a.filename}</strong>
                <small>
                  {(a.size / 1024).toFixed(1)} KB ·{" "}
                  {a.mime.split("/")[1].toUpperCase()}
                </small>
              </span>
              <Button variant="secondary" onClick={() => setView(a)}>
                <Eye size={15} />
                View
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <Empty
          title="No receipt attached"
          description="Attach the invoice or receipt to keep the financial record complete."
        />
      )}
      {editable && allowUpload && (
        <div className="attachment-upload">
          <Field
            label="Receipt file"
            help="paper-invoice"
            hint="PDF, PNG, JPG or WebP · up to 10 MB"
          >
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => choose(e.target.files?.[0])}
            />
          </Field>
          {duplicate && (
            <p className="warning-note">
              This file matches an existing receipt. Check that it belongs to
              this expense before uploading it again.
            </p>
          )}
          {selected && (
            <p className="small">
              Selected: <strong>{selected.name}</strong>
            </p>
          )}
          <div className="row-actions">
            <Button disabled={!selected || busy} onClick={upload}>
              <Upload size={16} />
              {busy ? "Uploading…" : "Upload receipt"}
            </Button>
            {mode === "demo" && (
              <Button variant="secondary" disabled={busy} onClick={demo}>
                <FilePlus2 size={16} />
                Choose demo receipt
              </Button>
            )}
          </div>
        </div>
      )}
      {view && (
        <ReceiptViewer attachment={view} onClose={() => setView(null)} />
      )}
    </Panel>
  );
}
