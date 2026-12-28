import { formatDate } from "@merqo/ui";
import type { ProgramStatsRow } from "@/lib/admin-data";
import type { StallNames } from "@/lib/admin-stalls";
import { programHealth, type ProgramHealth } from "@/lib/program-health";
import { MS_PER_DAY } from "@/lib/time";

/** A longer list would push the numbers and activity off the screen. */
export const ATTENTION_LIMIT = 8;

export type QuietProgram = {
  id: string;
  vendorId: string;
  title: string;
  detail: string;
  href: string;
};

export type PlatformTotals = {
  programs: number;
  active_programs: number;
  customers: number;
  stamps_issued: number;
  rewards_redeemed: number;
};

function healthOf(program: ProgramStatsRow, now: number): ProgramHealth {
  return programHealth(program, now);
}

function quietReason(program: ProgramStatsRow, now: number): string {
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
  programs: ProgramStatsRow[],
  now: number,
): QuietProgram[] {
  return programs
    .filter((p) => p.active && healthOf(p, now) === "quiet")
    .sort((a, b) =>
      (b.last_activity_at ?? "").localeCompare(a.last_activity_at ?? ""),
    )
    .map((p) => ({
      id: p.id,
      vendorId: p.vendor_id,
      title: p.name,
      detail: quietReason(p, now),
      href: `/admin/programs/${p.id}`,
    }));
}

// A failed stall read must not read as "this vendor has no stall name".
function shopName(vendorId: string, stalls: StallNames | null): string {
  if (!stalls || stalls.failed) return "Stall name could not be loaded";
  return stalls.names.get(vendorId) ?? "No stall name";
}

/** The attention item for a quiet program, naming its shop. */
export function withShop(program: QuietProgram, stalls: StallNames | null) {
  const { id, vendorId, title, detail, href } = program;
  return {
    id,
    title,
    detail: `${shopName(vendorId, stalls)}. ${detail}`,
    href,
  };
}

/**
 * Health counts cover switched-on programs only, so the quiet count is the
 * total behind the attention list.
 */
export function healthCounts(programs: ProgramStatsRow[], now: number) {
  const counts: Record<ProgramHealth | "off", number> = {
    active: 0,
    new: 0,
    quiet: 0,
    off: 0,
  };
  for (const p of programs) {
    counts[p.active ? healthOf(p, now) : "off"] += 1;
  }
  return counts;
}

export function totalsOf(programs: ProgramStatsRow[]): PlatformTotals {
  const sum = (of: (p: ProgramStatsRow) => number) =>
    programs.reduce((total, p) => total + of(p), 0);
  return {
    programs: programs.length,
    active_programs: programs.filter((p) => p.active).length,
    customers: sum((p) => p.customer_count),
    stamps_issued: sum((p) => p.stamps_issued),
    rewards_redeemed: sum((p) => p.rewards_redeemed),
  };
}

// Removing a card deletes its events, so no figure counts removed cards.
export function overviewMetrics(totals: PlatformTotals) {
  return [
    {
      label: "Programs",
      value: totals.programs,
      detail: `${totals.active_programs} switched on now`,
      href: "/admin/programs",
    },
    { label: "Customers", value: totals.customers, detail: "Current cards" },
    {
      label: "Stamps issued",
      value: totals.stamps_issued,
      detail: "All time, current cards",
    },
    {
      label: "Rewards redeemed",
      value: totals.rewards_redeemed,
      detail: "All time, current cards",
    },
  ];
}
