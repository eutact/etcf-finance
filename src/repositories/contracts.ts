import type {
  AuthorizedUser,
  FinanceCommand,
  FinanceState,
  Role,
  Attachment,
} from "../domain/models";
import type { SourceTable } from "../domain/importing";
export interface FinanceRepository {
  read(actorId: string): Promise<FinanceState>;
  execute(actorId: string, command: FinanceCommand): Promise<FinanceState>;
  subscribe(listener: () => void): () => void;
}
export interface AuthRepository {
  session(): Promise<AuthorizedUser | null>;
  login(role?: Role): Promise<AuthorizedUser | null>;
  logout(): Promise<void>;
  subscribe(listener: (user: AuthorizedUser | null) => void): () => void;
}
export interface StorageRepository {
  upload(
    file: File,
    expenseId: string,
    actor: AuthorizedUser,
  ): Promise<Omit<Attachment, "createdAt" | "createdBy">>;
  url(attachment: Attachment, actor: AuthorizedUser): Promise<string>;
  remove(path: string, actor: AuthorizedUser): Promise<void>;
}
export interface SheetRepository {
  read(url: string, tab: string): Promise<SourceTable>;
}

export interface IntegrationStatus {
  supabase: boolean;
  googleSheets: boolean;
  resend: boolean;
}
export interface IntegrationRepository {
  status(): Promise<IntegrationStatus>;
}

export interface ImportMappingRepository {
  read(
    headers: string[],
    actor: AuthorizedUser,
  ): Promise<import("../domain/import-mappings").MappingResult>;
  save(
    headers: string[],
    mapping: import("../domain/importing").ColumnMapping,
    actor: AuthorizedUser,
  ): Promise<void>;
}
