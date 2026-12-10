import { createClient } from "@supabase/supabase-js";
import type { IncomingMessage, ServerResponse } from "node:http";
import { validOrganizationEmail } from "../src/domain/permissions";
export interface ApiRequest extends IncomingMessage {
  body: unknown;
}
export function respond(
  response: ServerResponse,
  status: number,
  body: unknown,
) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.end(JSON.stringify(body));
}
export async function authenticated(request: ApiRequest, write = false) {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_PUBLISHABLE_KEY,
    origin = process.env.APP_ORIGIN;
  if (!url || !key || !origin) throw new Error("CONFIGURATION");
  if (request.headers.origin && request.headers.origin !== origin)
    throw new Error("ORIGIN");
  const token = request.headers.authorization?.match(
    /^Bearer ([A-Za-z0-9._-]+)$/,
  )?.[1];
  if (!token) throw new Error("AUTHORIZATION");
  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.email || !validOrganizationEmail(data.user.email))
    throw new Error("AUTHORIZATION");
  const actor = await client.rpc("finance_current_user");
  if (
    actor.error ||
    !actor.data ||
    (write && !["admin", "manager"].includes(actor.data.role))
  )
    throw new Error("AUTHORIZATION");
  return { client, actor: actor.data };
}

export async function limitedJson(
  response: Response,
  maximum = 4000000,
): Promise<unknown> {
  if (!response.body) throw new Error("Empty response");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximum) {
      await reader.cancel();
      throw new Error("The sheet exceeds the safe import size.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
