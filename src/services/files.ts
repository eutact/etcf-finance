export function safeFilename(name: string): string {
  const parts = name.normalize("NFKC").replaceAll("\\", "/").split("/");
  return (
    (parts.at(-1) || "receipt")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/^\.+/, "")
      .slice(0, 120) || "receipt"
  );
}
export async function fileHash(file: Blob): Promise<string> {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
export async function validateAttachment(file: File): Promise<void> {
  if (file.size < 1 || file.size > 10 * 1024 * 1024)
    throw new Error("Choose a receipt between 1 byte and 10 MB.");
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer()),
    ascii = String.fromCharCode(...head);
  const valid =
    file.type === "application/pdf"
      ? ascii.startsWith("%PDF-")
      : file.type === "image/png"
        ? head[0] === 137 && ascii.slice(1, 4) === "PNG"
        : file.type === "image/jpeg"
          ? head[0] === 255 && head[1] === 216 && head[2] === 255
          : file.type === "image/webp"
            ? ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP"
            : false;
  if (!valid)
    throw new Error(
      "Choose a genuine PDF, PNG, JPG or WebP file. The contents must match its file type.",
    );
}
