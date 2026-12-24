import { beforeEach, describe, expect, it, vi } from "vitest";

const { proof, from, query } = vi.hoisted(() => ({
  proof: vi.fn(),
  from: vi.fn(),
  query: { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/customer-proof", () => ({ readDeviceProof: proof }));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ from })),
}));

import { readSavedCard } from "./saved-card";

const vendor = "91111111-1111-4111-8111-111111111111";
const token = "a".repeat(32);

beforeEach(() => {
  vi.resetAllMocks();
  proof.mockResolvedValue(token);
  from.mockReturnValue(query);
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({
    data: { phone: "+6591234567" },
    error: null,
  });
});

describe("readSavedCard", () => {
  it("returns the holder of the proven token at this shop only", async () => {
    expect(await readSavedCard(vendor)).toEqual({
      phone: "+6591234567",
      token,
    });
    expect(query.eq.mock.calls).toEqual([
      ["card_token", token],
      ["programs.vendor_id", vendor],
    ]);
  });

  it("looks nothing up without a device proof", async () => {
    proof.mockResolvedValue(null);
    expect(await readSavedCard(vendor)).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it("looks nothing up for a refused caller", async () => {
    const admit = vi.fn(async () => false);
    expect(await readSavedCard(vendor, admit)).toBe("limited");
    expect(admit).toHaveBeenCalledWith(token);
    expect(from).not.toHaveBeenCalled();
  });

  it.each([
    ["no card", { data: null, error: null }],
    ["a malformed phone", { data: { phone: "123" }, error: null }],
  ])("returns null on %s", async (_label, result) => {
    query.maybeSingle.mockResolvedValue(result);
    expect(await readSavedCard(vendor)).toBeNull();
  });

  it("throws on a lookup error without repeating the database message", async () => {
    query.maybeSingle.mockResolvedValue({
      data: null,
      error: { message: "boom +6591234567" },
    });
    await expect(readSavedCard(vendor)).rejects.toThrow(
      /^saved card lookup failed$/,
    );
  });
});
