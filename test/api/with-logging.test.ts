import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withLogging } from "@/lib/with-logging";

const entry = {
  requestId: "trace",
  method: "GET",
  path: "/api/thing",
  durationMs: expect.any(Number),
};
const request = () =>
  new NextRequest("http://localhost/api/thing?token=private", {
    headers: { "x-request-id": "trace", authorization: "Bearer private" },
  });

afterEach(() => vi.restoreAllMocks());

describe("withLogging", () => {
  it("passes the response and context through and logs no secrets", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = new Response(null, { status: 201 });
    const handler = vi.fn(
      (_req: NextRequest, _ctx: { id: string }) => response,
    );
    const req = request();

    expect(await withLogging(handler)(req, { id: "a" })).toBe(response);
    expect(handler).toHaveBeenCalledWith(req, { id: "a" });
    expect(warn).toHaveBeenCalledExactlyOnceWith({ ...entry, status: 201 });
  });

  it("logs a 500 and rethrows when the handler throws", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failing = withLogging(() => {
      throw new Error("boom");
    });

    await expect(failing(request())).rejects.toThrow("boom");
    expect(warn).toHaveBeenCalledExactlyOnceWith({ ...entry, status: 500 });
  });
});
