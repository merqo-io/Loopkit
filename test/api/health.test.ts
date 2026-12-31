import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

afterEach(() => vi.restoreAllMocks());

describe("GET /api/health", () => {
  it("returns only status and timestamp with 200", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const res = await GET(new NextRequest("http://localhost/api/health"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "ok",
      timestamp: expect.any(String),
    });
  });
});
