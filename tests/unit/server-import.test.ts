import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import type { ServerResponse } from "node:http";
import handler from "../../api/import/google-sheet";
import { authenticated, type ApiRequest } from "../../server/auth";
vi.mock("../../server/auth", async (original) => ({
  ...(await original<typeof import("../../server/auth")>()),
  authenticated: vi.fn(),
}));
vi.mock("google-auth-library", () => ({
  GoogleAuth: class {
    async getAccessToken() {
      return "fictional-server-token";
    }
  },
}));

function request(body: unknown, method = "POST") {
  return { method, headers: {}, body } as ApiRequest;
}
function response() {
  const target = { statusCode: 0, setHeader: vi.fn(), end: vi.fn() };
  return { target, http: target as unknown as ServerResponse };
}
beforeEach(() => {
  vi.mocked(authenticated).mockResolvedValue(
    {} as Awaited<ReturnType<typeof authenticated>>,
  );
  vi.stubEnv(
    "GOOGLE_SERVICE_ACCOUNT_JSON",
    JSON.stringify({
      client_email: "test@example.invalid",
      private_key: "fictional-key-for-mocked-google-auth-only-1234567890",
      project_id: "test",
    }),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("private Sheets endpoint", () => {
  const url =
    "https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz012345/edit";
  it("requires authorization before making Google requests", async () => {
    vi.mocked(authenticated).mockRejectedValue(new Error("AUTHORIZATION"));
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const res = response();
    await handler(request({ url }), res.http);
    expect(res.target.statusCode).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects cross-origin requests without reading a sheet", async () => {
    vi.mocked(authenticated).mockRejectedValue(new Error("ORIGIN"));
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const res = response();
    await handler(request({ url }), res.http);
    expect(res.target.statusCode).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("gives a useful unavailable response when credentials are absent", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_JSON", "");
    const res = response();
    await handler(request({ url }), res.http);
    expect(res.target.statusCode).toBe(503);
    expect(res.target.end.mock.calls[0][0]).toContain("CSV or XLSX");
  });
  it("reads only the fixed Google endpoint and bounded, quoted tab range", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          values: [
            ["Name", "Adults"],
            ["Example", "2"],
          ],
        }),
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    const res = response();
    await handler(request({ url, tab: "O'Brien responses" }), res.http);
    expect(authenticated).toHaveBeenCalledWith(expect.anything(), true);
    const endpoint = new URL(fetcher.mock.calls[0][0]);
    expect(endpoint.origin).toBe("https://sheets.googleapis.com");
    expect(decodeURIComponent(endpoint.pathname)).toContain(
      "'O''Brien responses'!A1:BH5002",
    );
    expect(res.target.statusCode).toBe(200);
    expect(res.target.end.mock.calls[0][0]).not.toContain(
      "fictional-server-token",
    );
    expect(res.target.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      "no-store",
    );
  });
  it("refuses oversized row counts rather than silently dropping registrations", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({
              values: Array.from({ length: 5002 }, () => ["2"]),
            }),
          ),
        ),
    );
    const res = response();
    await handler(request({ url }), res.http);
    expect(res.target.statusCode).toBe(400);
    expect(res.target.end.mock.calls[0][0]).toContain("exceeds 5,000");
  });
  it("does not follow a malicious source URL", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const res = response();
    await handler(
      request({
        url: "https://docs.google.com.evil.invalid/spreadsheets/d/abcdefghijklmnopqrstuvwxyz012345",
      }),
      res.http,
    );
    expect(res.target.statusCode).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
