import { describe, expect, it } from "vitest";
import { entitlementPayloadSchema } from "./merqo-entitlement-contract";
import { isPaidEntitlement } from "./entitlement-cache";

const base = {
  email: "v@example.com",
  founder: false,
  stats_window: "90d",
  event_pass: null,
  valid_until: null,
  issued_at: "2026-12-01T00:00:00Z",
};

describe("entitlementPayloadSchema legacy starter tier", () => {
  it("normalises starter to paid for loopkit so the vendor is Pro", () => {
    const parsed = entitlementPayloadSchema.parse({
      ...base,
      kit: "loopkit",
      tier: "starter",
    });
    expect(parsed.tier).toBe("paid");
    expect(isPaidEntitlement(parsed)).toBe(true);
  });

  it("normalises starter to qkit for the qkit kit", () => {
    const parsed = entitlementPayloadSchema.parse({
      ...base,
      kit: "qkit",
      tier: "starter",
    });
    expect(parsed.tier).toBe("qkit");
  });

  it("still accepts free and rejects the qkit tier for loopkit", () => {
    expect(
      entitlementPayloadSchema.parse({ ...base, kit: "loopkit", tier: "free" })
        .tier,
    ).toBe("free");
    expect(
      entitlementPayloadSchema.safeParse({
        ...base,
        kit: "loopkit",
        tier: "qkit",
      }).success,
    ).toBe(false);
  });

  it("rejects starter for an unknown kit", () => {
    expect(
      entitlementPayloadSchema.safeParse({
        ...base,
        kit: "paykit",
        tier: "starter",
      }).success,
    ).toBe(false);
  });
});
