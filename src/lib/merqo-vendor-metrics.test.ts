import { describe, it, expect } from "vitest";
import {
  buildVendorMetrics,
  sevenDayWindowStart,
} from "./merqo-vendor-metrics";

describe("sevenDayWindowStart", () => {
  it("is Singapore midnight six days before today", () => {
    expect(sevenDayWindowStart(Date.parse("2026-12-23T04:00:00.000Z"))).toBe(
      "2026-12-16T16:00:00.000Z",
    );
  });

  it("moves forward at Singapore midnight, not UTC midnight", () => {
    expect(sevenDayWindowStart(Date.parse("2026-12-22T15:59:59.999Z"))).toBe(
      "2026-12-15T16:00:00.000Z",
    );
    expect(sevenDayWindowStart(Date.parse("2026-12-22T16:00:00.000Z"))).toBe(
      "2026-12-16T16:00:00.000Z",
    );
  });
});

describe("buildVendorMetrics", () => {
  it("orders the headline first and formats values as strings", () => {
    const payload = buildVendorMetrics(
      { visits7d: 12, rewards7d: 0, cards: 3 },
      Date.parse("2026-12-23T04:00:00.000Z"),
    );
    expect(payload.generated_at).toBe("2026-12-23T04:00:00.000Z");
    expect(payload.metrics.map((m) => [m.key, m.label, m.value])).toEqual([
      ["visits_7d", "Visits in the last 7 days", "12"],
      ["rewards_7d", "Rewards in the last 7 days", "0"],
      ["customers", "Cards issued", "3"],
    ]);
    expect(payload.metrics.map((m) => "hint" in m)).toEqual([
      true,
      false,
      false,
    ]);
  });
});
