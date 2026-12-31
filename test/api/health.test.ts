import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { withLogging } from "@/lib/with-logging";

const url = "http://localhost/api/health?token=private";
const request = new NextRequest(url, { headers: { "x-request-id": "trace" } });
const entry = { requestId: "trace", method: "GET", path: "/api/health" };
const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

it("answers 200 and logs no query string", async () => {
  const res = await GET(request);

  expect(await res.json()).toEqual({
    status: "ok",
    timestamp: expect.any(String),
  });
  expect(res.status).toBe(200);
  expect(warn).toHaveBeenLastCalledWith({
    ...entry,
    status: 200,
    durationMs: expect.any(Number),
  });
});

it("logs a 500 and rethrows when the handler throws", async () => {
  const failing = withLogging(() => {
    throw new Error("boom");
  });

  await expect(failing(request)).rejects.toThrow("boom");
  expect(warn).toHaveBeenLastCalledWith(
    expect.objectContaining({ ...entry, status: 500 }),
  );
});
