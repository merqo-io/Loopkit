import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BackButton,
  PageHeader,
  EmptyState,
  StatCard,
  formatDate,
  formatDateTime,
  ElevatedCard,
} from "@merqo/ui";
import { Gift, Stamp } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { ADMIN_MAIN } from "@/app/admin/admin-main";
import { getProgramDetail } from "@/lib/admin-data";
import { vendorHref } from "@/lib/admin-stalls";
import { programHealth } from "@/lib/program-health";
import { ProgramHealthBadge } from "@/app/admin/health-badge";
import { Badge } from "@merqo/ui/primitives";
import { Manage } from "@/app/admin/programs/[id]/manage";

export const revalidate = 0;

export const metadata = { title: "Program" };

export default async function AdminProgramDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const detail = await getProgramDetail(id);
  if (!detail) notFound();

  const { program, vendor_id, vendor_email, cards, events } = detail;
  // eslint-disable-next-line react-hooks/purity -- the wall clock is read once per request on purpose
  const now = Date.now();

  const stampsIssued = events.filter((e) => e.kind === "stamp").length;
  const rewardsRedeemed = cards.reduce((sum, c) => sum + c.reward_count, 0);
  const lastActivityAt = events[0]?.created_at ?? null;
  const health = programHealth(
    {
      customer_count: cards.length,
      last_activity_at: lastActivityAt,
      created_at: program.created_at,
    },
    now,
  );

  return (
    <main className={`${ADMIN_MAIN} space-y-8`}>
      <div className="space-y-3">
        <BackButton href="/admin/programs" label="All programs" />
        <PageHeader
          responsive
          eyebrow="Internal"
          title={program.name}
          className="mb-0"
        >
          <div className="flex flex-wrap items-center gap-2">
            <ProgramHealthBadge health={health} />
            <Badge variant={program.active ? "default" : "outline"}>
              {program.active ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="mt-2">
            Buy {program.stamps_required}, get 1 {program.reward_text}
          </p>
          <Link
            href={vendorHref(vendor_id)}
            className="inline-flex min-h-11 min-w-11 items-center wrap-anywhere underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            {vendor_email ?? "Not set"}
          </Link>
        </PageHeader>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          reverse
          label="Customers"
          value={String(cards.length)}
          valueClassName="font-mono tracking-tight tabular-nums"
        />
        <StatCard
          reverse
          label="Stamps issued"
          value={String(stampsIssued)}
          valueClassName="font-mono tracking-tight tabular-nums"
        />
        <StatCard
          reverse
          label="Rewards redeemed"
          value={String(rewardsRedeemed)}
          valueClassName="font-mono tracking-tight tabular-nums"
        />
        <StatCard
          reverse
          label="Last activity"
          value={lastActivityAt ? formatDate(lastActivityAt) : "Not set"}
          valueClassName="font-mono tracking-tight tabular-nums"
        />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-6">
        <section className="min-w-0 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Recent activity
          </h2>
          <ElevatedCard className="p-6">
            <ul className="space-y-2.5">
              {events.length > 0 ? (
                events.slice(0, 15).map((event) => {
                  const isRedeem = event.kind === "redeem";
                  return (
                    <li
                      key={event.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={
                            isRedeem
                              ? "grid size-7 shrink-0 place-items-center rounded-full bg-gold/20 text-gold-accent"
                              : "grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                          }
                        >
                          {isRedeem ? (
                            <Gift className="size-3.5" />
                          ) : (
                            <Stamp className="size-3.5" />
                          )}
                        </span>
                        <span className="min-w-0 truncate">
                          <span className="font-medium capitalize">
                            {event.kind}
                          </span>
                          <span className="ml-2 text-muted-foreground">
                            {event.phone ?? "Not set"}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {formatDateTime(event.created_at)}
                      </span>
                    </li>
                  );
                })
              ) : (
                <li>
                  <EmptyState title="No activity yet." className="py-6">
                    Stamps and redemptions will show here.
                  </EmptyState>
                </li>
              )}
            </ul>
          </ElevatedCard>
        </section>

        <section className="min-w-0 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Manage
          </h2>
          <Manage
            program={{
              id: program.id,
              name: program.name,
              active: program.active,
            }}
            cards={cards.map((c) => ({
              id: c.id,
              phone: c.phone,
              stamp_count: c.stamp_count,
              reward_count: c.reward_count,
            }))}
            stampsRequired={program.stamps_required}
          />
        </section>
      </div>
    </main>
  );
}
