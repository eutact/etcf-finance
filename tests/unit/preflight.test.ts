import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";

describe("production configuration check", () => {
  it("accepts a complete configuration without printing credentials", () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const secret = privateKey
      .export({ type: "pkcs8", format: "pem" })
      .toString();
    const result = spawnSync(
      process.execPath,
      ["scripts/production-preflight.mjs"],
      {
        encoding: "utf8",
        env: {
          PATH: process.env.PATH,
          VITE_APP_MODE: "production",
          VITE_SUPABASE_URL: "https://fictional.supabase.co",
          VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fictional_test_key",
          SUPABASE_URL: "https://fictional.supabase.co",
          SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fictional_test_key",
          APP_ORIGIN: "https://finance.edmontontamilcatholics.ca",
          GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({
            project_id: "fictional",
            client_email: "finance@fictional.iam.gserviceaccount.com",
            private_key: secret,
          }),
        },
      },
    );
    if (process.versions.node.startsWith("24.")) {
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("PASS");
    } else {
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Node.js 24.x");
    }
    expect(result.stdout + result.stderr).not.toContain(secret);
    expect(result.stdout + result.stderr).not.toContain(
      "sb_publishable_fictional_test_key",
    );
  });
  it("rejects privileged browser keys and missing services without exposing key values", () => {
    const result = spawnSync(
      process.execPath,
      ["scripts/production-preflight.mjs"],
      {
        encoding: "utf8",
        env: {
          PATH: process.env.PATH,
          VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_test_must_never_be_printed",
        },
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("never secret/service-role keys");
    expect(result.stderr).toContain("GOOGLE_SERVICE_ACCOUNT_JSON is required");
    expect(result.stderr).not.toContain("sb_secret_test_must_never_be_printed");
  });
});
