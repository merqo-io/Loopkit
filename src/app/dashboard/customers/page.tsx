import { CustomerSearchToolbar } from "./customer-search-toolbar";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireVendor } from "@/features/auth";
import { listPrograms, currentProgram } from "@/lib/program";
import { getProgress } from "@/lib/engine";
import { listCards } from "@/lib/cards";
import { listAllVendorCustomers, listVendorCustomers } from "@/lib/customers";
import {
  parseSegment,
  parseSort,
  segmentCounts,
  filterBySegment,
  sortCustomers,
  CUSTOMER_SEGMENTS,
  type CustomerSegment,
} from "@/lib/customer-segments";
import {
  formatDate,
  ElevatedCard,
  PageHeader,
  EmptyState,
  PageContainer,
} from "@merqo/ui";
import { cn } from "@merqo/ui/primitives";

import { VendorCustomerList } from "./vendor-customer-list";
import { CustomerControls } from "./customer-controls";
import { CustomersTabs } from "./customers-tabs";
import { OverviewCohortList } from "./overview-cohort";
import { parseOverviewCohort } from "@/lib/overview-cohorts";

type CustomersPageProps = {
  searchParams: Promise<{
    q?: string;
    p?: string;
    seg?: string;
    sort?: string;
    cohort?: string;
    c?: string;
  }>;
};

const PAGER_LINK_CLASS =
  "inline-flex h-11 items-center rounded-xl border bg-card px-6 text-sm font-semibold hover:bg-muted";

const SEGMENT_LABELS: Record<CustomerSegment, string> = {
  all: "All",
  ready: "Reward ready",
  new: "New this week",
  lapsed: "Not seen 30d+",
};

export const metadata = { title: "Customers" };

// The default view pages by keyset; segments and the away/progress sorts need
// card data for every customer, so they read the full set and show no pager.
// Counts always come from the full set so chips never shrink to one page.
async function loadVendorWide({
  q,
  c,
  seg,
  sort,
  nowMs,
}: {
  q: string | undefined;
  c: string | undefined;
  seg: CustomerSegment;
  sort: ReturnType<typeof parseSort>;
  nowMs: number;
}) {
  const all = await listAllVendorCustomers(q);
  const counts = segmentCounts(all, nowMs);
  if (seg === "all" && sort === "recent") {
    const page = await listVendorCustomers({ q, cursor: c });
    return {
      counts,
      customers: page.rows,
      nextCursor: page.nextCursor,
      showPager: Boolean(c || page.nextCursor),
    };
  }
  return {
    counts,
    customers: sortCustomers(filterBySegment(all, seg, nowMs), sort),
    nextCursor: null,
    showPager: false,
  };
}

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  await requireVendor();

  const programs = await listPrograms();
  const {
    q,
    p,
    seg: segRaw,
    sort: sortRaw,
    cohort: cohortRaw,
    c,
  } = await searchParams;
  const cohort = parseOverviewCohort(cohortRaw);
  if (cohort) return OverviewCohortList({ programs, cohort, p, q });

  if (!p && !segRaw && !sortRaw && programs.length === 1) {
    const qSuffix = q ? `&q=${encodeURIComponent(q)}` : "";
    redirect(`/dashboard/customers?p=${programs[0].id}${qSuffix}`);
  }

  if (!p) {
    const seg = parseSegment(segRaw);
    const sort = parseSort(sortRaw);
    const nowMs = new Date().getTime();
    const { counts, customers, nextCursor, showPager } = await loadVendorWide({
      q,
      c,
      seg,
      sort,
      nowMs,
    });

    const listHref = (value: CustomerSegment, pageCursor?: string) => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      params.set("seg", value);
      params.set("sort", sort);
      if (pageCursor) params.set("c", pageCursor);
      return `/dashboard/customers?${params.toString()}`;
    };
    const chipHref = (value: CustomerSegment) => listHref(value);

    return (
      <PageContainer className="space-y-8">
        <PageHeader
          responsive
          eyebrow="Your regulars"
          title="Customers"
          className="mb-0"
        >
          Everyone who has a card at your shop, across every program.
        </PageHeader>
        <CustomersTabs current="customers" />
        <CustomerSearchToolbar programs={programs} currentId="" query={q} />
        <div className="flex flex-wrap items-center gap-2">
          {CUSTOMER_SEGMENTS.map((value) => (
            <Link
              key={value}
              href={chipHref(value)}
              aria-current={seg === value ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                seg === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {SEGMENT_LABELS[value]} {counts[value]}
            </Link>
          ))}
          <div className="ml-auto">
            <CustomerControls sort={sort} preservedParams={{ q, seg }} />
          </div>
        </div>
        <VendorCustomerList customers={customers} />
        {showPager && (
          <nav
            aria-label="Customer pages"
            className="flex flex-wrap items-center gap-3"
          >
            {c && (
              <Link href={listHref(seg)} className={PAGER_LINK_CLASS}>
                Back to first page
              </Link>
            )}
            {nextCursor && (
              <Link
                href={listHref(seg, nextCursor)}
                rel="next"
                className={cn(PAGER_LINK_CLASS, "ml-auto")}
              >
                Next page
              </Link>
            )}
          </nav>
        )}
      </PageContainer>
    );
  }

  const program = currentProgram(programs, p);
  if (!program) redirect("/setup");

  const cards = await listCards(program.id, q);
  const now = new Date();

  return (
    <PageContainer className="space-y-8">
      <PageHeader
        responsive
        eyebrow="Your regulars"
        title="Customers"
        className="mb-0"
      >
        Everyone who has a {program.name} card.
      </PageHeader>
      <CustomersTabs current="customers" />

      <CustomerSearchToolbar
        programs={programs}
        currentId={program.id}
        query={q}
      />

      {cards.length === 0 ? (
        <EmptyState
          title="No customers yet."
          actions={
            <Link
              href={`/dashboard/counter?p=${program.id}`}
              className="rounded-lg border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted"
            >
              Open the Counter
            </Link>
          }
        >
          Customers appear here once they join {program.name} with your join
          code.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {cards.map((card) => (
            <ElevatedCard
              as="li"
              key={card.id}
              className="flex items-center justify-between gap-3 p-3 text-sm"
            >
              <div className="min-w-0">
                <Link
                  href={`/dashboard/customers/${encodeURIComponent(card.phone)}`}
                  className="font-medium hover:underline"
                >
                  {card.phone}
                </Link>
                <p className="mt-0.5 truncate text-muted-foreground">
                  {
                    getProgress(
                      program,
                      {
                        state: card.state,
                        stamp_count: card.stamp_count,
                        reward_count: card.reward_count,
                      },
                      now,
                    ).label
                  }
                  {card.reward_count > 0 &&
                    ` · ${card.reward_count} reward${card.reward_count === 1 ? "" : "s"}`}
                </p>
              </div>
              <span className="shrink-0 text-muted-foreground">
                {formatDate(card.updated_at)}
              </span>
            </ElevatedCard>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
