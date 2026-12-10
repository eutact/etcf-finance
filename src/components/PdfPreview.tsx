import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { ChevronLeft, ChevronRight } from "lucide-react";
GlobalWorkerOptions.workerSrc = worker;
export default function PdfPreview({ url }: { url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [document, setDocument] = useState<PDFDocumentProxy | null>(null),
    [page, setPage] = useState(1),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const task = getDocument({ url, useSystemFonts: true });
    void task.promise
      .then((value) => {
        if (active) setDocument(value);
      })
      .catch(() => {
        if (active)
          setError(
            "This PDF cannot be previewed. Download the original to review it.",
          );
      });
    return () => {
      active = false;
      void task.destroy();
    };
  }, [url]);
  useEffect(() => {
    if (!document || !canvas.current) return;
    let cancelled = false;
    let rendering: { cancel: () => void } | undefined;
    void document
      .getPage(page)
      .then((pdfPage) => {
        if (cancelled || !canvas.current) return;
        const element = canvas.current,
          context = element.getContext("2d");
        if (!context) return;
        const natural = pdfPage.getViewport({ scale: 1 }),
          width = Math.min(element.parentElement?.clientWidth || 500, 800),
          pixelRatio = Math.min(window.devicePixelRatio || 1, 2),
          viewport = pdfPage.getViewport({
            scale: (width / natural.width) * pixelRatio,
          });
        element.width = viewport.width;
        element.height = viewport.height;
        element.style.width = `${width}px`;
        element.style.height = `${viewport.height / pixelRatio}px`;
        const task = pdfPage.render({
          canvasContext: context,
          canvas: element,
          viewport,
        });
        rendering = task;
        void task.promise.catch(() => {
          if (!cancelled)
            setError(
              "The page could not be rendered. Download the original instead.",
            );
        });
      })
      .catch(() => {
        if (!cancelled) setError("The PDF page could not be read.");
      });
    return () => {
      cancelled = true;
      rendering?.cancel();
    };
  }, [document, page]);
  if (error) return <p className="error-notice">{error}</p>;
  return (
    <div className="pdf-preview">
      <div className="pdf-controls">
        <button
          className="icon-button"
          aria-label="Previous PDF page"
          disabled={!document || page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span>
          {document ? `Page ${page} of ${document.numPages}` : "Opening PDF…"}
        </span>
        <button
          className="icon-button"
          aria-label="Next PDF page"
          disabled={!document || page >= document.numPages}
          onClick={() => setPage((p) => p + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <canvas ref={canvas} aria-label={`Receipt PDF page ${page}`} role="img" />
    </div>
  );
}
