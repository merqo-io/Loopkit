import { describe, expect, it } from "vitest";
import type { ProgramStatsRow } from "@/lib/admin-data";
import {
  healthCounts,
  overviewMetrics,
  quietPrograms,
  totalsOf,
  withShop,
} from "./overview-model";

const NOW = Date.parse("2026-07-31T00:00:00Z");

function program(over: Partial<ProgramStatsRow>): ProgramStatsRow {
  return {
    id: "p",
    name: "Program",
    active: true,
    vendor_id: "v",
    customer_count: 10,
    stamps_issued: 0,
    rewards_redeemed: 0,
    last_activity_at: null,
    created_at: "2026-01-01T00:00:00Z",
    ...over,
  };
}

describe("quietPrograms", () => {
  it("says why in words and links to the program page", () => {
    const rows = quietPrograms(
      [
        program({ id: "never", name: "Never" }),
        program({
          id: "lapsed",
          name: "Lapsed",
          last_activity_at: "2026-07-11T00:00:00Z",
        }),
      ],
      NOW,
    );

    expect(rows.map((r) => r.href)).toEqual([
      "/admin/programs/lapsed",
      "/admin/programs/never",
    ]);
    expect(rows[0].detail).toMatch(/^No card activity for 20 days\. Last on /);
    expect(rows[1].detail).toMatch(/^No stamps or rewards yet\. Created /);
  });

  it("leaves out switched-off, new and active programs", () => {
    const rows = quietPrograms(
      [
        program({ active: false }),
        program({ customer_count: 0, created_at: "2026-07-30T00:00:00Z" }),
        program({ last_activity_at: "2026-07-30T00:00:00Z" }),
      ],
      NOW,
    );

    expect(rows).toEqual([]);
  });
});

describe("withShop", () => {
  const [quiet] = quietPrograms([program({})], NOW);

  it.each([
    ["the stall name", new Map([["v", "Kopi"]]), false, "Kopi."],
    ["a missing name", new Map(), false, "No stall name."],
    ["a failed read", new Map(), true, "Stall name could not be loaded."],
  ])("leads the reason with %s", (_case, names, failed, lead) => {
    const { detail } = withShop(quiet, { names, failed });

    expect(detail.startsWith(lead)).toBe(true);
  });
});

describe("healthCounts", () => {
  it("counts switched-off programs apart from the health of the rest", () => {
    const programs = [
      program({ active: false }),
      program({ last_activity_at: "2026-07-30T00:00:00Z" }),
      program({}),
    ];

    const counts = healthCounts(programs, NOW);

    expect(counts).toEqual({ active: 1, new: 0, quiet: 1, off: 1 });
    expect(counts.quiet).toBe(quietPrograms(programs, NOW).length);
  });
});

describe("totalsOf", () => {
  it("sums every program, switched off ones included", () => {
    const on = program({
      customer_count: 2,
      stamps_issued: 3,
      rewards_redeemed: 1,
    });
    const off = program({
      active: false,
      customer_count: 1,
      stamps_issued: 4,
      rewards_redeemed: 2,
    });

    expect(totalsOf([on, off])).toEqual({
      programs: 2,
      active_programs: 1,
      customers: 3,
      stamps_issued: 7,
      rewards_redeemed: 3,
    });
  });
});

describe("overviewMetrics", () => {
  it("folds switched-on programs into the programs figure and says what each covers", () => {
    const metrics = overviewMetrics({
      programs: 4,
      active_programs: 3,
      customers: 120,
      stamps_issued: 900,
      rewards_redeemed: 60,
    });

    expect(metrics.map((m) => m.label)).toEqual([
      "Programs",
      "Customers",
      "Stamps issued",
      "Rewards redeemed",
    ]);
    expect(metrics[0]).toMatchObject({ value: 4, href: "/admin/programs" });
    expect(metrics.map((m) => m.detail)).toEqual([
      "3 switched on now",
      "Current cards",
      "All time, current cards",
      "All time, current cards",
    ]);
  });
});
