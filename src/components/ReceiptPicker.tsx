import { useEffect, useRef, useState } from "react";
import { Camera, Upload, FileText, X } from "lucide-react";
import { validateAttachment } from "../services/files";
import { errorMessage } from "../app/context";
import { Button, ErrorNotice } from "./ui";
import { InlineHelp } from "./Help";
export function ReceiptPicker({
  files,
  onChange,
  disabled = false,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}) {
  const camera = useRef<HTMLInputElement>(null),
    device = useRef<HTMLInputElement>(null),
    [error, setError] = useState(""),
    [previews, setPreviews] = useState<{ file: File; url: string }[]>([]),
    [checking, setChecking] = useState(false);
  useEffect(() => {
    const items = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setPreviews(items);
    return () => items.forEach((item) => URL.revokeObjectURL(item.url));
  }, [files]);
  const select = async (list: FileList | null) => {
    if (!list?.length) return;
    setChecking(true);
    setError("");
    try {
      const added = Array.from(list);
      if (files.length + added.length > 10)
        throw new Error("Attach at most 10 receipt files.");
      if (
        [...files, ...added].reduce((sum, f) => sum + f.size, 0) >
        50 * 1024 * 1024
      )
        throw new Error("Keep the combined proof files under 50 MB.");
      for (const file of added) await validateAttachment(file);
      onChange([...files, ...added]);
    } catch (e) {
      setError(
        errorMessage(e) + " HEIC photos can be converted to JPG or PDF.",
      );
    } finally {
      setChecking(false);
      if (camera.current) camera.current.value = "";
      if (device.current) device.current.value = "";
    }
  };
  return (
    <section className="receipt-picker" aria-labelledby="receipt-picker-title">
      <h2 id="receipt-picker-title">Receipt / Invoice</h2>
      <p>
        Photograph a paper receipt or attach a file. Proof is saved with this
        expense.
      </p>
      <div className="receipt-picker-actions">
        <Button
          variant="secondary"
          disabled={disabled || checking}
          onClick={() => camera.current?.click()}
        >
          <Camera size={20} />
          Take Photo
        </Button>
        <Button
          variant="secondary"
          disabled={disabled || checking}
          onClick={() => device.current?.click()}
        >
          <Upload size={20} />
          Upload from Device
        </Button>
      </div>
      <input
        hidden
        ref={camera}
        type="file"
        aria-label="Take receipt photo"
        accept="image/*"
        capture="environment"
        disabled={disabled || checking}
        onChange={(e) => void select(e.target.files)}
      />
      <input
        hidden
        ref={device}
        type="file"
        aria-label="Upload receipt files"
        accept=".jpg,.jpeg,.png,.webp,.pdf"
        multiple
        disabled={disabled || checking}
        onChange={(e) => void select(e.target.files)}
      />
      <small>
        JPG, PNG, WebP or PDF · 10 MB per file · up to 10 files. Camera
        availability depends on your device; file upload always remains
        available.
      </small>
      <InlineHelp
        help="paper-invoice"
        label="Help with receipt photos and uploads"
      />
      {error && <ErrorNotice message={error} />}
      <div className="receipt-thumbnails">
        {previews.map(({ file, url }, i) => (
          <article className="receipt-thumbnail" key={`${file.name}-${i}`}>
            {file.type.startsWith("image/") ? (
              <img src={url} alt={`Selected proof: ${file.name}`} />
            ) : (
              <div className="receipt-pdf-tile">
                <FileText size={35} />
                <span>PDF</span>
              </div>
            )}
            <span title={file.name}>{file.name}</span>
            <button
              className="icon-button"
              type="button"
              disabled={disabled}
              aria-label={`Remove receipt ${file.name}`}
              onClick={() => onChange(files.filter((_, index) => i !== index))}
            >
              <X size={16} />
            </button>
          </article>
        ))}
      </div>
      {checking && <p role="status">Checking proof files…</p>}
    </section>
  );
}
