import { Sparkles } from "lucide-react";
import {
  ElevatedCard,
  PageContainer,
  PageHeader,
  PricingLadder,
  fetchPlanCatalog,
} from "@merqo/ui";
import { requireVendor } from "@/features/auth";
import { isPro, listPrograms, currentProgram } from "@/lib/program";
import { getProgramStats } from "@/lib/stats";
import { merqoBaseUrl } from "@merqo/ui/kit-api";
import { Badge } from "@merqo/ui/primitives";

// merqo-ui's tierLabel lives in a client-only module and crashes when called
// from a Server Component, so this page keeps its own copy of the labels.
const TIER_LABEL = { free: "Free", pro: "Pro" } as const;

// The ladder only accepts "qkit" or "all_access" as a highlight and the
// catalog has no loopkit-only plan; the qkit plan includes full loopkit, so
// a Pro vendor sits on that entry. Loopkit's own wire tier is "paid".
const LADDER_HIGHLIGHT = "qkit";

export const metadata = { title: "Plan" };

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  await requireVendor();
  const secret = process.env.MERQO_CUSTOMER_SECRET;
  const [pro, programs, catalog] = await Promise.all([
    isPro(),
    listPrograms(),
    fetchPlanCatalog(
      merqoBaseUrl(),
      secret ? { headers: { Authorization: `Bearer ${secret}` } } : undefined,
    ),
  ]);
  const { p } = await searchParams;
  const program = currentProgram(programs, p);
  const stats = program ? await getProgramStats(program.id) : null;

  return (
    <PageContainer width="form" className="space-y-7">
      <PageHeader
        eyebrow="Billing"
        title="Plan"
        action={
          <span className="inline-flex items-center gap-1.5">
            {pro && <Sparkles className="size-3.5 text-primary" />}
            <Badge variant={pro ? "gold" : "secondary"}>
              {pro ? TIER_LABEL.pro : TIER_LABEL.free}
            </Badge>
          </span>
        }
        className="mb-0"
      />

      {stats && stats.enrolled > 0 && program && (
        <ElevatedCard className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            How your program is doing
          </p>
          <p className="mt-1.5 text-sm">
            <strong className="font-semibold">
              {Math.round(stats.repeatVisitRate * 100)}%
            </strong>{" "}
            of your customers have come back for a second visit, and you have
            handed out{" "}
            <strong className="font-semibold">{stats.rewardsTotal}</strong>{" "}
            reward
            {stats.rewardsTotal === 1 ? "" : "s"} so far with {program.name}.
          </p>
        </ElevatedCard>
      )}

      <ElevatedCard
        as="section"
        className="px-5 py-4 text-sm text-muted-foreground"
      >
        {pro
          ? "You're on Pro, unlimited loyalty programs are unlocked. "
          : "You're on Free, with one active loyalty program. "}
        Change plan from your{" "}
        <a
          href={`${merqoBaseUrl()}/dashboard`}
          className="underline underline-offset-4"
        >
          merqo account
        </a>
        .
      </ElevatedCard>

      {catalog ? (
        <PricingLadder
          catalog={catalog}
          highlight={LADDER_HIGHLIGHT}
          notice="Try Pro free for 30 days. Free stays free."
          showEventPass={false}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Prices are unavailable right now. Check back later.
        </p>
      )}
    </PageContainer>
  );
}
