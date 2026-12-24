import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";

// The real proof module runs against a fake cookie jar, so these tests cover
// the marker check that guards the phone lookup.
const { jar, rpc, from, query, allow } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  return {
    jar: new Map<string, string>(),
    rpc: vi.fn(),
    from: vi.fn(),
    query,
    allow: vi.fn(),
  };
});
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      jar.has(name) ? { value: jar.get(name) } : undefined,
    set: (name: string, value: string) => jar.set(name, value),
    delete: (name: string) => jar.delete(name),
  })),
}));
vi.mock("@/lib/rate-limit", () => ({
  allowAnonymousAction: allow,
  RATE_LIMIT_MESSAGE: "Too many tries.",
}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ rpc, from })),
}));
vi.mock("@merqo/ui", () => ({ qrSvg: vi.fn(async () => "<svg></svg>") }));
vi.mock("@/lib/shop-name", () => ({
  getShopName: vi.fn(async () => "Kaya"),
  shownConsentWording: vi.fn(),
}));

import { openSavedCardAction } from "./open-saved-card-action";

const vendor = "91111111-1111-4111-8111-111111111111";
const token = "a".repeat(32);
const secret = "s".repeat(32);
const row = {
  program_id: "00550000-0000-4000-8000-000000000010",
  name: "Stamp Club",
  type: "stamp",
  config: {},
  state: {},
  stamp_count: 3,
  card_token: token,
  reward_text: "Free coffee",
  stamps_required: 10,
  expiry_days: null,
  cycle_started_at: null,
  active: true,
  replaced_by_name: null,
  replaced_by_stamp_count: null,
  vendor_avatar_url: null,
};

function saveCard(marker = true) {
  jar.set("loopkit_customer_" + vendor, token);
  if (marker)
    jar.set(
      "loopkit_device_" + vendor,
      createHmac("sha256", secret)
        .update(`loopkit-device-v1:${vendor}:${token}`)
        .digest("base64url"),
    );
}

beforeEach(() => {
  vi.clearAllMocks();
  jar.clear();
  vi.stubEnv("STAMP_QR_SECRET", secret);
  allow.mockResolvedValue(true);
  from.mockReturnValue(query);
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({
    data: { phone: "+6591234567" },
    error: null,
  });
  rpc.mockImplementation(async (name: string) =>
    name === "customer_join"
      ? { data: { cards: [row] }, error: null }
      : { data: false, error: null },
  );
});
afterEach(() => vi.unstubAllEnvs());

describe("openSavedCardAction", () => {
  it("opens the saved card for this shop without opting in to marketing", async () => {
    saveCard();
    const state = await openSavedCardAction(vendor);

    expect(state).toMatchObject({
      status: "found",
      phone: "+6591234567",
      marketing: { granted: false, saveFailed: false },
    });
    expect(state.cards).toHaveLength(1);
    expect(allow).toHaveBeenCalledWith("card-open", token);
    expect(from).toHaveBeenCalledWith("cards");
    expect(query.eq.mock.calls).toEqual([
      ["card_token", token],
      ["programs.vendor_id", vendor],
    ]);
    expect(rpc).toHaveBeenCalledWith("customer_join", {
      p_vendor: vendor,
      p_phone: "+6591234567",
      p_token: token,
      p_referral_code: null,
    });
    expect(rpc.mock.calls.map(([name]) => name)).not.toContain(
      "customer_set_marketing_consent",
    );
  });

  it("does nothing for a saved card without its device marker", async () => {
    saveCard(false);
    expect(await openSavedCardAction(vendor)).toEqual({ status: "idle" });
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(allow).not.toHaveBeenCalled();
  });

  it("rejects a malformed shop id before any lookup", async () => {
    saveCard();
    expect(await openSavedCardAction("nope")).toEqual({ status: "idle" });
    expect(from).not.toHaveBeenCalled();
  });

  it("reports the rate limit before looking up the phone", async () => {
    saveCard();
    allow.mockResolvedValue(false);
    expect(await openSavedCardAction(vendor)).toEqual({
      status: "error",
      message: "Too many tries.",
    });
    expect(from).not.toHaveBeenCalled();
  });

  it.each([
    ["no card at this shop", { data: null, error: null }],
    ["a lookup error", { data: null, error: { message: "boom" } }],
  ])("stays quiet on %s", async (_label, result) => {
    saveCard();
    query.maybeSingle.mockResolvedValue(result);
    expect(await openSavedCardAction(vendor)).toEqual({ status: "idle" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["a join error", { data: null, error: { message: "proof required" } }],
    ["a malformed reply", { data: { cards: "x" }, error: null }],
    ["no cards", { data: { cards: [] }, error: null }],
  ])("stays quiet on %s", async (_label, result) => {
    saveCard();
    rpc.mockResolvedValue(result);
    expect(await openSavedCardAction(vendor)).toEqual({ status: "idle" });
  });

  it("stays quiet when something throws", async () => {
    saveCard();
    rpc.mockRejectedValue(new Error("network"));
    expect(await openSavedCardAction(vendor)).toEqual({ status: "idle" });
  });
});
