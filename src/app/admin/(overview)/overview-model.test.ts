import { describe, expect, it } from "vitest";
import type { ProgramOverviewRow } from "@/lib/admin-data";
import { healthCounts, overviewMetrics, quietPrograms } from "./overview-model";

const NOW = Date.parse("2026-07-31T00:00:00Z");

function program(over: Partial<ProgramOverviewRow>): ProgramOverviewRow {
  return {
    id: "p",
    name: "Program",
    active: true,
    vendor_id: "v",
    vendor_email: null,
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

describe("healthCounts", () => {
  it("counts every program, switched off ones included", () => {
    expect(
      healthCounts(
        [
          program({ active: false }),
          program({ last_activity_at: "2026-07-30T00:00:00Z" }),
        ],
        NOW,
      ),
    ).toEqual({ active: 1, new: 0, quiet: 1 });
  });
});

describe("overviewMetrics", () => {
  it("folds active programs into the programs figure and names a period", () => {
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
    expect(metrics[0]).toMatchObject({
      value: 4,
      detail: "3 active. All time",
      href: "/admin/programs",
    });
    expect(metrics.every((m) => m.detail.includes("All time"))).toBe(true);
  });
});
