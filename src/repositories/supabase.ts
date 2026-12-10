import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AuthRepository,
  FinanceRepository,
  StorageRepository,
  SheetRepository,
  IntegrationRepository,
  IntegrationStatus,
  ImportMappingRepository,
} from "./contracts";
import type {
  AuthorizedUser,
  FinanceCommand,
  FinanceState,
  Attachment,
} from "../domain/models";
import { tableFromMatrix } from "../domain/importing";
import { googleSheetId } from "../domain/validation";
import { safeFilename, validateAttachment, fileHash } from "../services/files";
import { validOrganizationEmail } from "../domain/permissions";
export function makeSupabase(url: string, key: string) {
  return createClient(url, key, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}
const fail = (message: string) =>
  new Error(
    message || "The secure finance service could not complete this request.",
  );
export class SupabaseAuthRepository implements AuthRepository {
  constructor(private client: SupabaseClient) {}
  async session() {
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) return null;
    if (!data.user.email || !validOrganizationEmail(data.user.email))
      throw fail("This account is not authorized for ETCF Finance.");
    const result = await this.client.rpc("finance_current_user");
    if (result.error) throw fail(result.error.message);
    if (!result.data)
      throw fail(
        "Your ETCF account has not been activated for Finance. Contact an administrator.",
      );
    return result.data as AuthorizedUser;
  }
  async login() {
    const { error } = await this.client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/login",
        queryParams: { hd: "edmontontamilcatholics.ca" },
      },
    });
    if (error) throw fail(error.message);
    return null;
  }
  async logout() {
    const { error } = await this.client.auth.signOut();
    if (error) throw fail(error.message);
  }
  subscribe(listener: (user: AuthorizedUser | null) => void) {
    const { data } = this.client.auth.onAuthStateChange(() => {
      window.setTimeout(() => {
        void this.session()
          .then(listener)
          .catch(() => listener(null));
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }
}
export class SupabaseFinanceRepository implements FinanceRepository {
  constructor(private client: SupabaseClient) {}
  async read() {
    const { data, error } = await this.client.rpc("finance_snapshot");
    if (error) throw fail(error.message);
    return data as FinanceState;
  }
  async execute(_actorId: string, command: FinanceCommand) {
    const { data, error } = await this.client.rpc("finance_command", {
      command,
    });
    if (error) throw fail(error.message);
    return data as FinanceState;
  }
  subscribe(listener: () => void) {
    const channel = this.client
      .channel("finance-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "audit_logs" },
        listener,
      )
      .subscribe();
    return () => {
      void this.client.removeChannel(channel);
    };
  }
}
export class SupabaseStorageRepository implements StorageRepository {
  constructor(private client: SupabaseClient) {}
  async upload(file: File, expenseId: string) {
    await validateAttachment(file);
    const id = crypto.randomUUID(),
      filename = safeFilename(file.name),
      path = `invoices/${new Date().getUTCFullYear()}/${String(new Date().getUTCMonth() + 1).padStart(2, "0")}/${id}-${filename}`;
    const { error } = await this.client.storage
      .from("finance-invoices")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw fail(error.message);
    return {
      id,
      expenseId,
      path,
      filename,
      mime: file.type,
      size: file.size,
      hash: await fileHash(file),
    };
  }
  async url(attachment: Attachment) {
    const { data, error } = await this.client.storage
      .from("finance-invoices")
      .createSignedUrl(attachment.path, 60);
    if (error) throw fail(error.message);
    return data.signedUrl;
  }
  async remove(path: string) {
    const { error } = await this.client.storage
      .from("finance-invoices")
      .remove([path]);
    if (error) throw fail(error.message);
  }
}
export class GoogleSheetRepository implements SheetRepository {
  constructor(private client: SupabaseClient) {}
  async read(url: string, tab: string) {
    googleSheetId(url);
    const { data } = await this.client.auth.getSession();
    if (!data.session) throw fail("Sign in before importing a private sheet.");
    const response = await fetch("/api/import/google-sheet", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url, tab }),
    });
    const body: unknown = await response.json();
    if (!response.ok)
      throw fail(
        typeof body === "object" && body && "error" in body
          ? String(body.error)
          : "We could not read this Google Sheet. Check sharing permissions and try again.",
      );
    if (
      !body ||
      typeof body !== "object" ||
      !("rows" in body) ||
      !Array.isArray(body.rows)
    )
      throw fail("The sheet response was invalid.");
    return tableFromMatrix(body.rows as unknown[][], url);
  }
}

export class ServerIntegrationRepository implements IntegrationRepository {
  constructor(private client: SupabaseClient) {}
  async status(): Promise<IntegrationStatus> {
    const { data } = await this.client.auth.getSession();
    if (!data.session) throw fail("Sign in to check integration status.");
    const response = await fetch("/api/status", {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    });
    if (!response.ok) throw fail("Integration status could not be verified.");
    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      !("supabase" in result) ||
      !("googleSheets" in result) ||
      !("resend" in result)
    )
      throw fail("Invalid integration status response.");
    return {
      supabase: result.supabase === true,
      googleSheets: result.googleSheets === true,
      resend: result.resend === true,
    };
  }
}

export class SupabaseImportMappingRepository implements ImportMappingRepository {
  constructor(private client: SupabaseClient) {}
  async read(headers: string[]) {
    const { data, error } = await this.client.rpc("finance_import_mapping", {
      source_headers: headers,
      saved_mapping: null,
    });
    if (error) throw fail(error.message);
    return data as import("../domain/import-mappings").MappingResult;
  }
  async save(
    headers: string[],
    mapping: import("../domain/importing").ColumnMapping,
  ) {
    const { data: errorData, error } = await this.client.rpc(
      "finance_import_mapping",
      { source_headers: headers, saved_mapping: mapping },
    );
    void errorData;
    if (error) throw fail(error.message);
  }
}
