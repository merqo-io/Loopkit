import { sgDayKey } from "@merqo/ui";
import { MS_PER_DAY } from "@/lib/time";

// Today plus the six Singapore days before it, the same days as the last seven
// bars of the Stats page chart. Singapore has no daylight saving, so the fixed
// offset is exact.
export function sevenDayWindowStart(nowMs: number): string {
  const firstDay = sgDayKey(new Date(nowMs - 6 * MS_PER_DAY).toISOString());
  return new Date(`${firstDay}T00:00:00+08:00`).toISOString();
}

export type VendorMetricCounts = {
  visits7d: number;
  rewards7d: number;
  cards: number;
};

// The contract's order matters: merqo shows the first metric as the headline.
export function buildVendorMetrics(counts: VendorMetricCounts, nowMs: number) {
  return {
    product: "loopkit",
    generated_at: new Date(nowMs).toISOString(),
    metrics: [
      {
        key: "visits_7d",
        label: "Visits in the last 7 days",
        value: String(counts.visits7d),
        hint: "Stamps and visits recorded, counting today",
      },
      {
        key: "rewards_7d",
        label: "Rewards redeemed in the last 7 days",
        value: String(counts.rewards7d),
        hint: "Redeemed rewards and winning visits",
      },
      {
        key: "customers",
        label: "Customers with a card",
        value: String(counts.cards),
        hint: "Counted once for each program they join",
      },
    ],
  };
}
