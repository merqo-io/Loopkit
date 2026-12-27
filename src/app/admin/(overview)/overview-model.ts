import { formatDate } from "@merqo/ui";
import type { PlatformTotals, ProgramOverviewRow } from "@/lib/admin-data";
import { programHealth, type ProgramHealth } from "@/lib/program-health";
import { MS_PER_DAY } from "@/lib/time";

/** A longer list would push the numbers and activity off the screen. */
export const ATTENTION_LIMIT = 8;

export type QuietProgram = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

function healthOf(program: ProgramOverviewRow, now: number): ProgramHealth {
  return programHealth(program, now);
}

function quietReason(program: ProgramOverviewRow, now: number): string {
  if (!program.last_activity_at) {
    return `No stamps or rewards yet. Created ${formatDate(program.created_at)}.`;
  }
  const days = Math.floor(
    (now - Date.parse(program.last_activity_at)) / MS_PER_DAY,
  );
  return `No card activity for ${days} days. Last on ${formatDate(program.last_activity_at)}.`;
}

/**
 * Switched-on programs that have gone quiet, most recently active first since
 * those are the likeliest to be won back. A switched-off program was stopped on
 * purpose, so it is not listed.
 */
export function quietPrograms(
  programs: ProgramOverviewRow[],
  now: number,
): QuietProgram[] {
  return programs
    .filter((p) => p.active && healthOf(p, now) === "quiet")
    .sort((a, b) =>
      (b.last_activity_at ?? "").localeCompare(a.last_activity_at ?? ""),
    )
    .map((p) => ({
      id: p.id,
      title: p.name,
      detail: quietReason(p, now),
      href: `/admin/programs/${p.id}`,
    }));
}

/** Counts over every program, matching the badges on the Programs list. */
export function healthCounts(programs: ProgramOverviewRow[], now: number) {
  const counts: Record<ProgramHealth, number> = {
    active: 0,
    new: 0,
    quiet: 0,
  };
  for (const p of programs) counts[healthOf(p, now)] += 1;
  return counts;
}

export function overviewMetrics(totals: PlatformTotals) {
  return [
    {
      label: "Programs",
      value: totals.programs,
      detail: `${totals.active_programs} active. All time`,
      href: "/admin/programs",
    },
    {
      label: "Customers",
      value: totals.customers,
      detail: "One per card. All time",
    },
    { label: "Stamps issued", value: totals.stamps_issued, detail: "All time" },
    {
      label: "Rewards redeemed",
      value: totals.rewards_redeemed,
      detail: "All time",
    },
  ];
}
