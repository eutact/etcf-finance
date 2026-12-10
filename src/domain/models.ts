export type Role = "admin" | "manager" | "viewer";
export type MassStatus =
  "draft" | "open" | "reconciliation" | "closed" | "archived";
export type PaymentMethod =
  "Cash" | "Interac e-Transfer" | "Cheque" | "Card" | "Other";
export const paymentMethods: PaymentMethod[] = [
  "Cash",
  "Interac e-Transfer",
  "Cheque",
  "Card",
  "Other",
];
export type UnitBasis = "person" | "family" | "flat" | "manual";
export interface AuthorizedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  canReopen: boolean;
  lastLogin: string | null;
}
export interface Category {
  id: string;
  name: string;
  type: "revenue" | "expense";
  active: boolean;
}
export interface Rate {
  categoryId: string;
  unitCents: number;
  basis: UnitBasis;
}
export interface RateSchedule {
  id: string;
  name: string;
  from: string;
  to: string | null;
  rates: Rate[];
  active: boolean;
}
export interface MassPeriod {
  id: string;
  title: string;
  date: string;
  location: string;
  status: MassStatus;
  notes: string;
  rates: Rate[];
  scheduleId: string;
  openingCashCents: number;
  createdBy: string;
  createdAt: string;
  closedAt: string | null;
  closedBy: string | null;
}
export interface Registration {
  id: string;
  massId: string;
  name: string;
  email: string;
  phone: string;
  adults: number;
  children: number;
  interest: string;
  intention: string;
  notes: string;
  expectedCents: number;
  rawRowId: string | null;
  waived: boolean;
  waiverReason: string;
  createdAt: string;
}
export interface ImportRow {
  id: string;
  batchId: string;
  rowNumber: number;
  raw: Record<string, string>;
  fingerprint: string;
  status: "imported" | "skipped" | "review";
}
export interface ImportBatch {
  id: string;
  massId: string;
  source: string;
  createdAt: string;
  createdBy: string;
  imported: number;
  skipped: number;
  review: number;
}
export interface CollectionTransaction {
  id: string;
  number: string;
  massId: string;
  registrationId: string | null;
  date: string;
  notes: string;
  status: "recorded" | "void";
  voidReason: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  requestPayload?: string;
}
export interface CollectionLine {
  id: string;
  transactionId: string;
  categoryId: string;
  quantity: number;
  unitCents: number;
  amountCents: number;
  expression: string;
  overrideReason: string;
}
export interface PaymentRecord {
  id: string;
  transactionId: string;
  method: PaymentMethod;
  amountCents: number;
  reference: string;
}
export interface Expense {
  id: string;
  number: string;
  massId: string | null;
  date: string;
  vendor: string;
  description: string;
  categoryId: string;
  amountCents: number;
  taxCents: number;
  method: PaymentMethod;
  invoiceNumber: string;
  notes: string;
  status: "draft" | "recorded" | "reimbursed" | "void";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
export interface Attachment {
  id: string;
  expenseId: string;
  path: string;
  filename: string;
  mime: string;
  size: number;
  hash: string;
  createdBy: string;
  createdAt: string;
}
export interface Reconciliation {
  id: string;
  massId: string;
  totals: Record<PaymentMethod, number>;
  verified: Record<PaymentMethod, number>;
  differenceCents: number;
  notes: string;
  createdBy: string;
  createdAt: string;
  reopenedAt: string | null;
}
export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  before: unknown;
  after: unknown;
  reason: string;
}
export interface AppSettings {
  organization: string;
  currency: "CAD";
  timezone: "America/Edmonton";
  fiscalStartMonth: number;
  defaultCategoryId: string;
  materialDifferenceCents: number;
}
export interface FinanceState {
  version: 1;
  revision: number;
  users: AuthorizedUser[];
  categories: Category[];
  schedules: RateSchedule[];
  masses: MassPeriod[];
  registrations: Registration[];
  imports: ImportBatch[];
  importRows: ImportRow[];
  transactions: CollectionTransaction[];
  lines: CollectionLine[];
  payments: PaymentRecord[];
  expenses: Expense[];
  attachments: Attachment[];
  reconciliations: Reconciliation[];
  audit: AuditEntry[];
  settings: AppSettings;
}
export interface RegistrationDraft {
  name: string;
  email: string;
  phone: string;
  adults: number;
  children: number;
  interest: string;
  intention: string;
  notes: string;
}
export interface PreviewRow extends RegistrationDraft {
  rowNumber: number;
  raw: Record<string, string>;
  fingerprint: string;
  errors: string[];
  duplicate: boolean;
  skip: boolean;
}
export type FinanceCommand =
  | {
      type: "createMass";
      title: string;
      date: string;
      location: string;
      notes: string;
      openingCashCents: number;
    }
  | {
      type: "updateMass";
      id: string;
      title: string;
      date: string;
      location: string;
      notes: string;
      status: "draft" | "open" | "reconciliation";
    }
  | { type: "import"; massId: string; source: string; rows: PreviewRow[] }
  | {
      type: "saveRegistration";
      id?: string;
      massId: string;
      data: RegistrationDraft;
      reason: string;
    }
  | { type: "waive"; id: string; reason: string }
  | {
      type: "saveCollection";
      id?: string;
      requestId?: string;
      massId: string;
      registrationId: string | null;
      date: string;
      notes: string;
      lines: Omit<CollectionLine, "id" | "transactionId">[];
      payments: Omit<PaymentRecord, "id" | "transactionId">[];
      reason: string;
    }
  | { type: "voidCollection"; id: string; reason: string }
  | {
      type: "saveExpense";
      id?: string;
      attachments?: Omit<Attachment, "createdBy" | "createdAt">[];
      data: Omit<
        Expense,
        "id" | "number" | "createdBy" | "createdAt" | "updatedAt"
      >;
      reason: string;
    }
  | { type: "attach"; data: Omit<Attachment, "createdBy" | "createdAt"> }
  | {
      type: "closeMass";
      massId: string;
      verified: Record<PaymentMethod, number>;
      notes: string;
    }
  | { type: "reopenMass"; massId: string; reason: string }
  | { type: "archiveMass"; massId: string; reason: string }
  | {
      type: "changeRates";
      effectiveFrom: string;
      offeringCents: number;
      intentionCents: number;
    }
  | { type: "saveSchedule"; data: RateSchedule }
  | { type: "saveCategory"; data: Category }
  | { type: "saveUser"; data: AuthorizedUser }
  | { type: "saveSettings"; data: AppSettings }
  | { type: "export"; entity: string; entityId: string; format: string }
  | { type: "login" };
