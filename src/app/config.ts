const env = import.meta.env;
const url = env.VITE_SUPABASE_URL?.trim() || "",
  key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
export function publicKeyAllowed(value: string): boolean {
  if (value.startsWith("sb_publishable_")) return true;
  if (value.startsWith("sb_secret_")) return false;
  try {
    const payload = JSON.parse(atob(value.split(".")[1]));
    return payload.role === "anon";
  } catch {
    return false;
  }
}
export const mode =
  import.meta.env.DEV && env.VITE_APP_MODE !== "production" && !url && !key
    ? "demo"
    : "production";
export const configurationError =
  mode === "production" &&
  (!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(url) || !publicKeyAllowed(key))
    ? "Production access is not configured. Add the public Supabase URL and publishable key. Demo authentication is available only in local development."
    : null;
export const publicConfig = { url, key };
