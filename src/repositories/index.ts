import { mode, publicConfig, configurationError } from "../app/config";
import type {
  AuthRepository,
  FinanceRepository,
  StorageRepository,
  SheetRepository,
  IntegrationRepository,
  ImportMappingRepository,
} from "./contracts";
import {
  DemoAuthRepository,
  DemoFinanceRepository,
  DemoStorageRepository,
  DemoImportMappingRepository,
} from "./demo";
import {
  makeSupabase,
  SupabaseAuthRepository,
  SupabaseFinanceRepository,
  SupabaseStorageRepository,
  GoogleSheetRepository,
  ServerIntegrationRepository,
  SupabaseImportMappingRepository,
} from "./supabase";
const unavailable = new Proxy(
  {},
  {
    get: () => () =>
      Promise.reject(
        new Error(
          configurationError || "Production services are not configured.",
        ),
      ),
  },
);
let auth: AuthRepository,
  finance: FinanceRepository,
  storage: StorageRepository,
  sheets: SheetRepository,
  integrations: IntegrationRepository,
  importMappings: ImportMappingRepository;
if (mode === "demo") {
  importMappings = new DemoImportMappingRepository();
  auth = new DemoAuthRepository();
  finance = new DemoFinanceRepository();
  storage = new DemoStorageRepository();
  integrations = {
    status: async () => ({
      supabase: false,
      googleSheets: false,
      resend: false,
    }),
  };
  sheets = {
    read: async () => {
      throw new Error(
        "Private Google Sheets require the production server integration. Use the sample registrations, CSV or XLSX in local demo mode.",
      );
    },
  };
} else if (!configurationError) {
  const client = makeSupabase(publicConfig.url, publicConfig.key);
  importMappings = new SupabaseImportMappingRepository(client);
  auth = new SupabaseAuthRepository(client);
  finance = new SupabaseFinanceRepository(client);
  storage = new SupabaseStorageRepository(client);
  sheets = new GoogleSheetRepository(client);
  integrations = new ServerIntegrationRepository(client);
} else {
  importMappings = unavailable as ImportMappingRepository;
  auth = unavailable as AuthRepository;
  finance = unavailable as FinanceRepository;
  storage = unavailable as StorageRepository;
  sheets = unavailable as SheetRepository;
  integrations = unavailable as IntegrationRepository;
}
export const repositories = {
  auth,
  finance,
  storage,
  sheets,
  integrations,
  importMappings,
};
