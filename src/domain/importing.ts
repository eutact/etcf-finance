import Papa from "papaparse";
import type { FinanceState, PreviewRow, RegistrationDraft } from "./models";
import { registrationSchema } from "./validation";
export const importFields = [
  "name",
  "email",
  "phone",
  "adults",
  "children",
  "interest",
  "intention",
] as const;
export type ImportField = (typeof importFields)[number];
export type ColumnMapping = Record<ImportField, string>;
export const fieldLabels: Record<ImportField, string> = {
  name: "Family / registrant name",
  email: "Email address",
  phone: "Phone (optional)",
  adults: "Adults",
  children: "Children above 5",
  interest: "Reading / prayer interest",
  intention: "Mass intention",
};
export interface SourceTable {
  headers: string[];
  rows: Record<string, string>[];
  source: string;
}
const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export function autoMap(headers: string[]): ColumnMapping {
  const find = (patterns: string[]) =>
    headers.find((h) => patterns.some((p) => normalize(h).includes(p))) || "";
  return {
    name: find([
      "nameandcontact",
      "familyname",
      "registrantname",
      "fullname",
      "name",
    ]),
    email: find(["emailaddress", "email"]),
    phone: find(["phonenumber", "contactnumber", "phone", "telephone"]),
    adults: find(["numberofadults", "adults"]),
    children: find([
      "numberofkids6yearsandabove",
      "children6yearsandabove",
      "numberofkidsaboveage5",
      "childrenabove5",
      "kidsabove",
      "children",
      "kids",
    ]),
    interest: find([
      "biblereading",
      "readingsprayers",
      "interestedindoing",
      "reading",
      "prayerinterest",
    ]),
    intention: find(["massintentions", "massintention", "intention"]),
  };
}
export function tableFromMatrix(
  matrix: unknown[][],
  source: string,
): SourceTable {
  if (matrix.length < 2)
    throw new Error(
      "The file needs a header row and at least one registration.",
    );
  if (matrix.length > 5001)
    throw new Error("Import at most 5,000 rows at a time.");
  const headers = matrix[0].map(
    (v, i) => String(v ?? "").trim() || `Column ${i + 1}`,
  );
  if (headers.length > 60 || new Set(headers).size !== headers.length)
    throw new Error("Use unique column headings and no more than 60 columns.");
  const rows = matrix
    .slice(1)
    .filter((row) => row.some((v) => String(v ?? "").trim()))
    .map((row) =>
      Object.fromEntries(
        headers.map((h, i) => [h, String(row[i] ?? "").slice(0, 5000)]),
      ),
    );
  return { headers, rows, source };
}
export async function readRegistrationFile(file: File): Promise<SourceTable> {
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Choose a CSV or XLSX file under 10 MB.");
  if (/\.csv$/i.test(file.name)) {
    const parsed = Papa.parse<string[]>(await file.text(), {
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length)
      throw new Error(
        "This CSV is malformed. Check its quotes and separators.",
      );
    return tableFromMatrix(parsed.data, file.name);
  }
  if (/\.xlsx$/i.test(file.name)) {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer(), {
      type: "array",
      cellFormula: false,
      cellHTML: false,
      bookVBA: false,
    });
    const first = workbook.Sheets[workbook.SheetNames[0]];
    return tableFromMatrix(
      XLSX.utils.sheet_to_json<unknown[]>(first, {
        header: 1,
        defval: "",
        raw: false,
      }),
      file.name,
    );
  }
  throw new Error("Choose a .csv or .xlsx file.");
}
export async function previewRegistrations(
  table: SourceTable,
  mapping: ColumnMapping,
  state: FinanceState,
  massId: string,
): Promise<PreviewRow[]> {
  if (!mapping.name || !mapping.adults)
    throw new Error("Map the name and adult-count columns before continuing.");
  const exact = new Set(
    state.importRows
      .filter(
        (r) =>
          r.status === "imported" &&
          state.imports.some((b) => b.id === r.batchId && b.massId === massId),
      )
      .map((r) => r.fingerprint),
  );
  const identities = new Set(
    state.registrations
      .filter((r) => r.massId === massId)
      .map((r) => r.email.trim().toLowerCase() || normalize(r.name)),
  );
  const result: PreviewRow[] = [];
  for (let i = 0; i < table.rows.length; i++) {
    const raw = table.rows[i],
      get = (field: ImportField) => String(raw[mapping[field]] ?? "").trim();
    let name = get("name"),
      phone = mapping.phone === mapping.name ? "" : get("phone");
    // Keep original combined fields untouched in raw; split only the editable copy.
    const combined = name.match(/(\+?[\d(][\d\s().-]{6,22}\d)\s*$/);
    if (
      combined &&
      combined[1].replace(/\D/g, "").length >= 7 &&
      combined[1].replace(/\D/g, "").length <= 15
    ) {
      if (!phone || mapping.phone === mapping.name) phone = combined[1];
      name = name
        .replace(combined[1], "")
        .replace(/[\s,;|:/-]+$/, "")
        .trim();
    }
    const number = (s: string) =>
      /^(?:none|nil|n\/a|na|-)?$/i.test(s)
        ? 0
        : /^\d+$/.test(s)
          ? Number(s)
          : NaN;
    const intention = get("intention");
    const data: RegistrationDraft = {
      name,
      email: get("email").toLowerCase(),
      phone,
      adults: number(get("adults")),
      children: number(get("children")),
      interest: get("interest"),
      intention: /^(?:no|non|none|nil|n\/a|na|not applicable|-|0)$/i.test(
        intention,
      )
        ? ""
        : intention,
      notes: "",
    };
    const checked = registrationSchema.safeParse(data);
    const errors = checked.success
      ? []
      : checked.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`);
    const canonical = JSON.stringify(
      Object.entries(raw).sort(([a], [b]) => a.localeCompare(b)),
    );
    const fingerprint = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(canonical),
        ),
      ),
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const identity = data.email || normalize(data.name),
      duplicate = exact.has(fingerprint) || identities.has(identity);
    result.push({
      ...data,
      rowNumber: i + 2,
      raw,
      fingerprint,
      errors,
      duplicate,
      skip: errors.length > 0 || duplicate,
    });
    exact.add(fingerprint);
    identities.add(identity);
  }
  return result;
}
export const sampleMatrix: unknown[][] = [
  [
    "Timestamp",
    "Email Address",
    "Name and Contact Number",
    "Number of Adults",
    "Number of kids above age 5",
    "Are you interested in doing Bible readings/prayers?",
    "Please provide Mass intentions if any",
  ],
  [
    "2026-11-07 10:00:00",
    "sample.family@example.invalid",
    "Sample Family 780-555-0142",
    "2",
    "3",
    "Yes",
    "For our family",
  ],
  [
    "2026-11-07 10:05:00",
    "river.family@example.invalid",
    "River Family 780-555-0143",
    "2",
    "1",
    "No",
    "",
  ],
  [
    "2026-11-07 10:10:00",
    "meadow.family@example.invalid",
    "Meadow Family 780-555-0144",
    "1",
    "0",
    "Yes",
    "Thanksgiving",
  ],
];
