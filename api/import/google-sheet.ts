import type { ServerResponse } from "node:http";
import { GoogleAuth } from "google-auth-library";
import { z } from "zod";
import {
  authenticated,
  respond,
  limitedJson,
  type ApiRequest,
} from "../../server/auth";
import { googleSheetId, sheetSourceSchema } from "../../src/domain/validation";
const credentialsSchema = z.object({
  client_email: z.email(),
  private_key: z.string().min(40),
  project_id: z.string().min(1),
});
export default async function handler(
  request: ApiRequest,
  response: ServerResponse,
) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return respond(response, 405, {
      error: "Use POST to read a private registration sheet.",
    });
  }
  try {
    await authenticated(request, true);
    if (Number(request.headers["content-length"] || 0) > 16000)
      throw new Error("SIZE");
    const input =
      typeof request.body === "string"
        ? JSON.parse(request.body)
        : request.body;
    if (JSON.stringify(input).length > 16000) throw new Error("SIZE");
    const { url, tab } = sheetSourceSchema.parse(input),
      id = googleSheetId(url);
    if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON)
      return respond(response, 503, {
        error:
          "Google Sheets is not configured yet. Use CSV or XLSX, or ask the administrator to configure the server service account.",
      });
    const credentials = credentialsSchema.parse(
      JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
    );
    const google = new GoogleAuth({
      credentials,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
    const accessToken = await google.getAccessToken();
    if (!accessToken) throw new Error("GOOGLE");
    if (Array.from(tab).some((char) => char.charCodeAt(0) < 32))
      throw new Error("TAB");
    const range = tab
      ? `'${tab.replaceAll("'", "''")}'!A1:BH5002`
      : "A1:BH5002";
    const result = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}?majorDimension=ROWS&valueRenderOption=FORMATTED_VALUE`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!result.ok)
      return respond(response, result.status === 403 ? 403 : 400, {
        error:
          "We could not read this Google Sheet. Share it with the ETCF Finance service account, check the tab name and try again.",
      });
    const body: unknown = await limitedJson(result);
    const parsed = z
      .object({
        values: z
          .array(z.array(z.union([z.string(), z.number(), z.boolean()])))
          .max(5002),
      })
      .parse(body);
    if (parsed.values.length > 5001)
      return respond(response, 400, {
        error:
          "This sheet exceeds 5,000 registrations. Import a smaller batch.",
      });
    const rows = parsed.values.map((row) =>
      row.slice(0, 60).map((cell) => String(cell).slice(0, 5000)),
    );
    return respond(response, 200, { rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "CONFIGURATION")
      return respond(response, 503, {
        error: "The secure import service is not configured.",
      });
    if (message === "AUTHORIZATION" || message === "ORIGIN")
      return respond(response, 403, {
        error: "Your account is not authorized to import registrations.",
      });
    return respond(response, 400, {
      error:
        "We could not read this Google Sheet. Check its URL, sharing permissions and tab name, then try again.",
    });
  }
}
