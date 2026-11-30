import { dollarsToCents } from "@merqo/ui";

// programs.reward_cost_cents stores integer cents while the form collects
// dollars. Blank stays null (no cost recorded) and is never turned into 0;
// zero is a real cost and stays 0.
export function rewardCostCents(dollars: number | undefined): number | null {
  if (dollars === undefined) return null;
  return dollarsToCents(dollars);
}
