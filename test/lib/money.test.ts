import { describe, expect, it } from "vitest";
import { rewardCostCents } from "@/lib/money";

describe("rewardCostCents", () => {
  it("returns null when the field was left blank", () => {
    expect(rewardCostCents(undefined)).toBeNull();
  });

  it("keeps a zero cost as 0 rather than blank", () => {
    expect(rewardCostCents(0)).toBe(0);
  });

  it("rounds on the decimal digits", () => {
    expect(rewardCostCents(6.5)).toBe(650);
    expect(rewardCostCents(1.005)).toBe(101);
  });

  it("returns null for a value that is not a money amount", () => {
    expect(rewardCostCents(Number.NaN)).toBeNull();
  });
});
