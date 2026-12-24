import { describe, it, expect, vi, beforeEach } from "vitest";

const { rpc, readProof, saveProof, allow } = vi.hoisted(() => ({
  rpc: vi.fn(),
  readProof: vi.fn(),
  saveProof: vi.fn(),
  allow: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/rate-limit", () => ({
  allowAnonymousAction: allow,
  RATE_LIMIT_MESSAGE: "Too many tries.",
}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ rpc })),
}));
vi.mock("@/lib/customer-proof", async () => {
  const { z } = await import("zod");
  return {
    customerTokenSchema: z.string().regex(/^[a-f0-9]{32}$/),
    readCustomerProof: readProof,
    saveCustomerProof: saveProof,
  };
});
vi.mock("@/lib/merqo-vendor-profile", () => ({
  getOrCreateVendorProfile: vi.fn(async () => ({ stall_name: "Kaya Toast" })),
}));

import { claimScanAction } from "./actions";
import { signStampToken } from "@/lib/stamp-token";

const program = "00560000-0000-4000-8000-000000000010";
const vendor = "00560000-0000-4000-8000-000000000001";
const card = "a".repeat(32);
const result = {
  vendor_id: vendor,
  card_token: card,
  stamp_count: 3,
  stamps_required: 10,
  reward_text: "Free coffee",
};

function form(overrides: Record<string, string | undefined> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    t: signStampToken(program),
    phone: "91234567",
    name: "Tan",
    ...overrides,
  }))
    if (value !== undefined) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("STAMP_QR_SECRET", "s".repeat(40));
  readProof.mockResolvedValue(null);
  saveProof.mockResolvedValue(undefined);
  allow.mockResolvedValue(true);
});

describe("claimScanAction", () => {
  it("claims one stamp for a valid code and stores only the returned proof", async () => {
    rpc
      .mockResolvedValueOnce({ data: vendor, error: null })
      .mockResolvedValueOnce({ data: result, error: null });
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state).toEqual({
      status: "success",
      stampCount: 3,
      stampsRequired: 10,
      rewardText: "Free coffee",
      vendorId: vendor,
    });
    expect(rpc).toHaveBeenLastCalledWith(
      "customer_scan_stamp_claim",
      expect.objectContaining({
        p_program: program,
        p_phone: "+6591234567",
        p_token: null,
      }),
    );
    expect(saveProof).toHaveBeenCalledWith(vendor, card);
  });

  it("refuses an expired code before any RPC", async () => {
    vi.useFakeTimers();
    const t = signStampToken(program);
    vi.advanceTimersByTime(91_000);
    const state = await claimScanAction({ status: "idle" }, form({ t }));
    vi.useRealTimers();
    expect(state.message).toMatch(/expired/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns the generic error when the signing secret is missing", async () => {
    const data = form();
    vi.stubEnv("STAMP_QR_SECRET", "");
    const state = await claimScanAction({ status: "idle" }, data);
    expect(state).toEqual({
      status: "error",
      message: "Something went wrong. Please try again.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("refuses a tampered code before any RPC", async () => {
    const [body, sig] = signStampToken(program).split(".");
    const state = await claimScanAction(
      { status: "idle" },
      form({ t: `${body}x.${sig}` }),
    );
    expect(state.message).toMatch(/isn't valid/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("shows how long is left when the card is on cooldown", async () => {
    rpc
      .mockResolvedValueOnce({ data: vendor, error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { message: "scan_cooldown:42" },
      });
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state.message).toBe(
      "You already collected a stamp here. Come back in about 42 minutes.",
    );
    expect(saveProof).not.toHaveBeenCalled();
  });

  it("refuses a code already used by the same card", async () => {
    rpc
      .mockResolvedValueOnce({ data: vendor, error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { message: "scan_duplicate" },
      });
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state.message).toMatch(/already collected/);
  });

  it("rejects a paused or archived program", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state.message).toMatch(/isn't taking stamps/);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("maps a missing card proof to recovery without leaking DB text", async () => {
    rpc
      .mockResolvedValueOnce({ data: vendor, error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { message: "customer proof required" },
      });
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state.message).toMatch(/saved card/);
  });

  it("stops a rate-limited caller before any RPC", async () => {
    allow.mockResolvedValue(false);
    const state = await claimScanAction({ status: "idle" }, form());
    expect(state.message).toBe("Too many tries.");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects malformed input", async () => {
    const state = await claimScanAction(
      { status: "idle" },
      form({ phone: "1".repeat(31) }),
    );
    expect(state.status).toBe("error");
    expect(rpc).not.toHaveBeenCalled();
  });
});
