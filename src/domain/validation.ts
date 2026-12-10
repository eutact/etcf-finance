import { z } from "zod";
import { validDate } from "./dates";
export const dateSchema = z.string().refine(validDate, "Enter a real date.");
export const centsSchema = z.number().int().min(0).max(100_000_000);
export const registrationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter a family or registrant name.")
      .max(160),
    email: z.union([z.email(), z.literal("")]),
    phone: z.string().max(80),
    adults: z.number().int().min(0).max(100),
    children: z.number().int().min(0).max(100),
    interest: z.string().max(500),
    intention: z.string().max(2000),
    notes: z.string().max(2000),
  })
  .refine((r) => r.adults + r.children > 0, {
    message: "Add at least one attendee.",
    path: ["adults"],
  });
export const massSchema = z.object({
  title: z.string().trim().min(3).max(160),
  date: dateSchema,
  location: z.string().trim().min(3).max(240),
  notes: z.string().max(2000),
  openingCashCents: centsSchema,
});
export const expenseSchema = z
  .object({
    massId: z.string().nullable(),
    date: dateSchema,
    vendor: z.string().trim().min(2).max(160),
    description: z.string().trim().min(2).max(1000),
    categoryId: z.string().min(1),
    amountCents: centsSchema.min(1),
    taxCents: centsSchema,
    method: z.enum(["Cash", "Interac e-Transfer", "Cheque", "Card", "Other"]),
    invoiceNumber: z.string().max(120),
    notes: z.string().max(2000),
    status: z.enum(["draft", "recorded", "reimbursed", "void"]),
  })
  .refine((e) => e.taxCents <= e.amountCents, {
    message: "Tax cannot exceed the expense total.",
    path: ["taxCents"],
  });
export const sheetSourceSchema = z.object({
  url: z.string().max(1000),
  tab: z.string().max(100).default(""),
});
export function googleSheetId(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Paste a valid Google Sheets URL.");
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "docs.google.com" ||
    parsed.username ||
    parsed.password ||
    parsed.port
  )
    throw new Error("Use an HTTPS docs.google.com spreadsheet URL.");
  const match = parsed.pathname.match(
    /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,100})(?:\/|$)/,
  );
  if (!match)
    throw new Error("This URL does not identify a Google spreadsheet.");
  return match[1];
}
