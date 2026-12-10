import type { ServerResponse } from "node:http";
import { authenticated, respond, type ApiRequest } from "../server/auth";
export default async function handler(
  request: ApiRequest,
  response: ServerResponse,
) {
  if (request.method !== "GET")
    return respond(response, 405, { error: "Use GET." });
  try {
    await authenticated(request);
    return respond(response, 200, {
      supabase: true,
      googleSheets: !!process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
      resend: false,
    });
  } catch {
    return respond(response, 403, {
      error: "Authorized ETCF access is required.",
    });
  }
}
