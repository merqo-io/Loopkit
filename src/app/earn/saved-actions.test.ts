import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";

// The real proof and saved-card modules run against a fake cookie jar, so these
// tests cover the marker check behind the one-tap claim.
const { jar, rpc, from, query, allow, optIn } = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  from: vi.fn(),
  query: { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() },
  allow: vi.fn(),
  optIn: vi.fn(),
}));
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
vi.mock("@/lib/shop-name", () => ({ shownConsentWording: optIn }));

import { claimEarnAction, claimScanAction, type EarnState } from "./actions";
import { signStampToken } from "@/lib/stamp-token";

const order = "00560000-0000-4000-8000-000000000100";
const program = "00560000-0000-4000-8000-000000000200";
const vendor = "00560000-0000-4000-8000-000000000001";
const otherVendor = "00560000-0000-4000-8000-000000000002";
const token = "a".repeat(32);
const phone = "+6591234567";
const secret = "s".repeat(32);
const idle: EarnState = { status: "idle" };
const result = {
  vendor_id: vendor,
  card_token: token,
  stamp_count: 4,
  stamps_required: 10,
  reward_text: "Free coffee",
};
const success = {
  status: "success",
  stampCount: 4,
  stampsRequired: 10,
  rewardText: "Free coffee",
  vendorId: vendor,
};
const recovery = expect.stringContaining("open it in your usual browser");
let claimReply: { data: unknown; error: { message: string } | null };

function saveCard(shop = vendor, marker = true) {
  jar.set("loopkit_customer_" + shop, token);
  if (marker)
    jar.set(
      "loopkit_device_" + shop,
      createHmac("sha256", secret)
        .update(`loopkit-device-v1:${shop}:${token}`)
        .digest("base64url"),
    );
}

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

const claimCalls = () =>
  rpc.mock.calls.filter(([name]) => String(name).endsWith("_claim"));

beforeEach(() => {
  vi.resetAllMocks();
  jar.clear();
  vi.stubEnv("STAMP_QR_SECRET", secret);
  claimReply = { data: result, error: null };
  allow.mockResolvedValue(true);
  from.mockReturnValue(query);
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({ data: { phone }, error: null });
  rpc.mockImplementation(async (name: string) =>
    String(name).endsWith("_vendor")
      ? { data: vendor, error: null }
      : claimReply,
  );
});
afterEach(() => vi.unstubAllEnvs());

const links = [
  {
    kind: "order",
    action: claimEarnAction,
    fields: (): Record<string, string> => ({ order }),
    rpcName: "customer_qkit_earn_claim",
    rpcArgs: (): Record<string, unknown> => ({ p_order_id: order }),
  },
  {
    kind: "scan",
    action: claimScanAction,
    fields: (): Record<string, string> => ({ t: signStampToken(program) }),
    rpcName: "customer_scan_stamp_claim",
    rpcArgs: (): Record<string, unknown> => ({
      p_program: program,
      p_nonce: expect.any(String),
    }),
  },
];

describe.each(links)("one-tap $kind claim", (link) => {
  const tap = (extra: Record<string, string> = {}) =>
    link.action(idle, form({ ...link.fields(), mode: "saved", ...extra }));

  it("claims with the server-read phone and token", async () => {
    saveCard();
    expect(await tap()).toEqual(success);
    expect(rpc).toHaveBeenLastCalledWith(link.rpcName, {
      ...link.rpcArgs(),
      p_phone: phone,
      p_name: null,
      p_token: token,
    });
    expect(allow.mock.calls).toEqual([
      ["earn", token],
      ["earn", phone],
    ]);
  });

  it("ignores forged phone, token, name and offers fields", async () => {
    saveCard();
    await tap({
      phone: "98765432",
      token: "b".repeat(32),
      name: "Mallory",
      marketing_opt_in: "on",
      shown_shop_name: "Kaya",
    });
    expect(claimCalls()).toEqual([
      [
        link.rpcName,
        { ...link.rpcArgs(), p_phone: phone, p_name: null, p_token: token },
      ],
    ]);
    expect(optIn).not.toHaveBeenCalled();
    expect(rpc.mock.calls.map(([name]) => name)).not.toContain(
      "customer_set_marketing_consent",
    );
  });

  it.each([
    ["no saved card", () => {}],
    ["a token without its marker", () => saveCard(vendor, false)],
    ["a card for another shop", () => saveCard(otherVendor)],
    [
      "another shop's marker",
      () => {
        saveCard(otherVendor);
        saveCard(vendor, false);
        jar.set(
          "loopkit_device_" + vendor,
          jar.get("loopkit_device_" + otherVendor)!,
        );
      },
    ],
  ])("falls back to the form with %s", async (_label, arrange) => {
    arrange();
    expect(await tap()).toEqual({
      status: "error",
      message: recovery,
      fallback: true,
    });
    expect(from).not.toHaveBeenCalled();
    expect(claimCalls()).toEqual([]);
  });

  it("falls back when the database wants new proof", async () => {
    saveCard();
    claimReply = { data: null, error: { message: "customer proof required" } };
    expect(await tap()).toEqual({
      status: "error",
      message: recovery,
      fallback: true,
    });
  });

  it("limits on the token before the phone lookup", async () => {
    saveCard();
    allow.mockResolvedValue(false);
    expect(await tap()).toEqual({
      status: "error",
      message: "Too many tries.",
    });
    expect(from).not.toHaveBeenCalled();
    expect(claimCalls()).toEqual([]);
  });

  it("limits on the phone before claiming", async () => {
    saveCard();
    allow.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await tap()).toEqual({
      status: "error",
      message: "Too many tries.",
    });
    expect(claimCalls()).toEqual([]);
  });
});

describe("one-tap errors", () => {
  const orderTap = () => claimEarnAction(idle, form({ order, mode: "saved" }));

  it("says an order was claimed elsewhere only when the phone is proven", async () => {
    saveCard();
    claimReply = { data: null, error: { message: "order already claimed" } };
    expect(await orderTap()).toEqual({
      status: "error",
      message: "This order's stamp was already claimed with another number.",
    });

    const typed = await claimEarnAction(
      idle,
      form({ order, phone: "91234567" }),
    );
    claimReply = { data: null, error: { message: "customer proof required" } };
    expect(
      await claimEarnAction(idle, form({ order, phone: "91234567" })),
    ).toEqual(typed);
    expect(typed.message).toEqual(recovery);
  });

  const generic = {
    status: "error",
    message: "Something went wrong. Please try again.",
  };

  it("keeps one-tap on any other order claim error", async () => {
    saveCard();
    claimReply = { data: null, error: { message: "deadlock detected" } };
    expect(await orderTap()).toEqual(generic);
    // The typed path keeps one message for every order error.
    expect(
      (await claimEarnAction(idle, form({ order, phone: "91234567" }))).message,
    ).toEqual(recovery);
  });

  it.each(links)(
    "keeps one-tap on a $kind claim when the saved card lookup fails",
    async (link) => {
      saveCard();
      query.maybeSingle.mockResolvedValue({
        data: null,
        error: { message: "boom" },
      });
      expect(
        await link.action(idle, form({ ...link.fields(), mode: "saved" })),
      ).toEqual(generic);
      expect(claimCalls()).toEqual([]);
    },
  );

  it.each(links)(
    "answers every other number alike on a $kind claim when the lookup fails",
    async (link) => {
      saveCard();
      query.maybeSingle.mockResolvedValue({
        data: null,
        error: { message: "boom" },
      });
      for (const typed of ["91234567", "98765432"])
        expect(
          await link.action(
            idle,
            form({ ...link.fields(), mode: "other", phone: typed }),
          ),
        ).toEqual(generic);
      expect(claimCalls()).toEqual([]);
    },
  );

  it.each([
    ["scan_cooldown:12", "Come back in about 12 minutes."],
    ["scan_duplicate", "You already collected a stamp with this code."],
  ])("maps %s on a one-tap scan", async (message, shown) => {
    saveCard();
    claimReply = { data: null, error: { message } };
    const state = await claimScanAction(
      idle,
      form({ t: signStampToken(program), mode: "saved" }),
    );
    expect(state.message).toContain(shown);
    expect(state.fallback).toBeUndefined();
  });

  it("refuses an expired stamp code before any lookup", async () => {
    saveCard();
    const state = await claimScanAction(
      idle,
      form({
        t: signStampToken(program, new Date(Date.now() - 3_600_000)),
        mode: "saved",
      }),
    );
    expect(state.message).toContain("This code has expired.");
    expect(rpc).not.toHaveBeenCalled();
    expect(allow).not.toHaveBeenCalled();
  });
});

describe.each(links)("another number on a $kind claim", (link) => {
  const submit = (extra: Record<string, string>) =>
    link.action(idle, form({ ...link.fields(), mode: "other", ...extra }));
  const sent = () => claimCalls()[0][1] as Record<string, unknown>;

  it.each([
    ["a new number gets no token", { phone: "98765432" }, null],
    ["the saved number keeps the cookie token", { phone: "91234567" }, token],
    [
      "a typed card code wins",
      { phone: "98765432", token: "b".repeat(32) },
      "b".repeat(32),
    ],
  ])("%s", async (_label, fields, expected) => {
    saveCard();
    expect(await submit(fields)).toEqual(success);
    expect(sent().p_token).toBe(expected);
  });

  it("does not trust a cookie without its marker", async () => {
    saveCard(vendor, false);
    await submit({ phone: "91234567" });
    expect(sent().p_token).toBeNull();
  });
});
