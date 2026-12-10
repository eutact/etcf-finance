import { createPrivateKey } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

// Configuration checks only: never prints credentials or provisions services.
const issues = [];
const required = (name) => {
  const value = process.env[name]?.trim();
  if (!value) issues.push(`${name} is required.`);
  return value || "";
};
const publicKey = (value) => {
  if (value.startsWith("sb_publishable_")) return true;
  if (value.startsWith("sb_secret_")) return false;
  try {
    return (
      JSON.parse(Buffer.from(value.split(".")[1], "base64url")).role === "anon"
    );
  } catch {
    return false;
  }
};
const browserUrl = required("VITE_SUPABASE_URL");
const browserKey = required("VITE_SUPABASE_PUBLISHABLE_KEY");
const serverUrl = required("SUPABASE_URL");
const serverKey = required("SUPABASE_PUBLISHABLE_KEY");
const origin = required("APP_ORIGIN");
if (required("VITE_APP_MODE") !== "production")
  issues.push("VITE_APP_MODE must be production.");
if (!/^https:\/\/[a-z0-9.-]+$/i.test(browserUrl))
  issues.push("VITE_SUPABASE_URL must be an HTTPS origin.");
if (!publicKey(browserKey) || !publicKey(serverKey))
  issues.push(
    "Use Supabase publishable or legacy anon keys, never secret/service-role keys.",
  );
if (browserUrl !== serverUrl || browserKey !== serverKey)
  issues.push(
    "Browser and server must use the same Finance project URL and public key.",
  );
if (origin !== "https://finance.edmontontamilcatholics.ca")
  issues.push(
    "APP_ORIGIN must be https://finance.edmontontamilcatholics.ca for the production launch.",
  );
if (process.versions.node.split(".")[0] !== "24")
  issues.push("Use Node.js 24.x, matching the hosting runtime.");
for (const name of Object.keys(process.env)) {
  if (
    name.startsWith("VITE_") &&
    /secret|private|service.?role|password/i.test(name)
  )
    issues.push(`${name} must not be exposed in the browser build.`);
}
if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
  try {
    const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    if (
      !credentials.project_id ||
      !/^[^@]+@[^@]+\.iam\.gserviceaccount\.com$/.test(credentials.client_email)
    )
      throw new Error();
    createPrivateKey(credentials.private_key);
  } catch {
    issues.push(
      "GOOGLE_SERVICE_ACCOUNT_JSON must contain valid service-account credentials and a parseable private key.",
    );
  }
} else {
  issues.push(
    "GOOGLE_SERVICE_ACCOUNT_JSON is required for the requested private Sheets imports; CSV/XLSX remains available without it.",
  );
}
const migrations = readdirSync(
  new URL("../supabase/migrations/", import.meta.url),
).filter((name) => name.endsWith(".sql"));
if (migrations.length !== 8)
  issues.push("Review the expected eight Finance migrations before launch.");
const config = JSON.parse(
  readFileSync(new URL("../vercel.json", import.meta.url), "utf8"),
);
if (config.outputDirectory !== "dist")
  issues.push("Vercel output directory must be dist.");
if (issues.length) {
  console.error("Production configuration is incomplete:");
  for (const issue of issues) console.error(`- ${issue}`);
  process.exitCode = 1;
} else {
  console.log(
    "PASS: production configuration shape is valid. No credentials were printed.",
  );
  console.log(
    "Next: verify OAuth, allowlist, all eight migrations, RLS, private Sheet access, receipt storage and backup restoration against the configured services. This check does not verify connectivity or grant launch approval.",
  );
}
