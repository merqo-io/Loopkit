import Link from "next/link";
import {
  AdminOverview,
  ElevatedCard,
  EmptyState,
  type AdminOverviewAttentionItem,
  type AdminOverviewShortcutGroup,
} from "@merqo/ui";
import { ActivityTable } from "@/app/admin/(overview)/activity-table";
import {
  ATTENTION_LIMIT,
  healthCounts,
  overviewMetrics,
  quietPrograms,
} from "@/app/admin/(overview)/overview-model";
import { ProgramHealthBadge } from "@/app/admin/health-badge";
import { requireAdmin } from "@/lib/admin";
import {
  listProgramsOverview,
  platformTotals,
  recentActivity,
  type ActivityRow,
  type ProgramOverviewRow,
} from "@/lib/admin-data";
import { STALL_NAMES_NOTICE } from "@/lib/admin-stalls";
import { loadFailed } from "@/lib/load-failed";

export const revalidate = 0;

export const metadata = { title: "Overview" };

function attentionItems(
  programs: ProgramOverviewRow[],
  now: number,
): AdminOverviewAttentionItem[] {
  const quiet = quietPrograms(programs, now);
  const items: AdminOverviewAttentionItem[] = quiet
    .slice(0, ATTENTION_LIMIT)
    .map((item) => ({
      ...item,
      status: <ProgramHealthBadge health="quiet" />,
    }));
  const rest = quiet.length - items.length;
  if (rest > 0) {
    items.push({
      id: "more-quiet",
      title: `${rest} more quiet ${rest === 1 ? "program" : "programs"}`,
      detail: "See the Health column on the Programs list.",
      href: "/admin/programs",
    });
  }
  return items;
}

function healthShortcuts(
  programs: ProgramOverviewRow[],
  now: number,
): AdminOverviewShortcutGroup[] {
  const counts = healthCounts(programs, now);
  return [
    {
      title: "Programs by health",
      // The Programs list has no health filter, so only the total links there.
      items: [
        { label: "Active", value: counts.active },
        { label: "New", value: counts.new },
        { label: "Quiet", value: counts.quiet },
        {
          label: "All programs",
          value: programs.length,
          href: "/admin/programs",
        },
      ],
    },
  ];
}

// The shared overview has no failed state for this panel, so it says so itself.
function activityPanel(rows: ActivityRow[] | null) {
  if (!rows) {
    return (
      <ElevatedCard className="p-6">
        <p role="alert" className="text-sm text-destructive">
          Could not load recent activity.
        </p>
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        >
          Try again
        </Link>
      </ElevatedCard>
    );
  }
  if (rows.length === 0) {
    return (
      <ElevatedCard className="p-6">
        <EmptyState title="No activity yet." className="py-6">
          Stamps and redemptions across all shops will show here.
        </EmptyState>
      </ElevatedCard>
    );
  }
  const stallNamesMissing = rows.some((e) => e.vendor_id && !e.shop_name);
  return (
    <div className="space-y-2">
      {stallNamesMissing && (
        <p role="status" className="text-sm text-muted-foreground">
          {STALL_NAMES_NOTICE}
        </p>
      )}
      <ElevatedCard className="overflow-hidden">
        <ActivityTable rows={rows} />
      </ElevatedCard>
    </div>
  );
}

export default async function AdminOverviewPage() {
  await requireAdmin();

  const [totals, programs, activity] = await Promise.all([
    platformTotals().catch(loadFailed),
    listProgramsOverview().catch(loadFailed),
    recentActivity(15).catch(loadFailed),
  ]);
  // eslint-disable-next-line react-hooks/purity -- the wall clock is read once per request on purpose
  const now = Date.now();

  return (
    <AdminOverview
      attention={programs ? attentionItems(programs, now) : null}
      metrics={totals ? overviewMetrics(totals) : null}
      activity={{ content: activityPanel(activity) }}
      shortcuts={programs ? healthShortcuts(programs, now) : []}
      LinkComponent={Link}
    />
  );
}
