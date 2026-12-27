"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn, formatDate } from "@merqo/ui";
import type { ProgramOverviewRow } from "@/lib/admin-data";
import { programHealth, type ProgramHealth } from "@/lib/program-health";
import { ProgramHealthBadge } from "@/app/admin/health-badge";
import { vendorHref } from "@/lib/admin-stalls";

// `DataTable` is a `@merqo/ui` Client Component, so its `columns` cell
// renderers and `getRowKey` function can't be handed to it from the Server
// Component page. This client boundary owns them; the page passes only
// serializable data (`rows` plus `now`, a server-captured timestamp).
export function ProgramsTable({
  rows,
  now,
}: {
  rows: ProgramOverviewRow[];
  now: number;
}) {
  const columns: DataTableColumn<ProgramOverviewRow>[] = [
    {
      header: "Shop",
      cell: (p) => (
        <>
          <Link
            href={`/admin/programs/${p.id}`}
            className="inline-flex min-h-11 min-w-11 items-center font-medium text-primary hover:underline"
          >
            {p.name}
          </Link>
          {!p.active && (
            <span className="ml-2 text-xs text-muted-foreground">inactive</span>
          )}
        </>
      ),
    },
    {
      header: "Vendor",
      cell: (p) => (
        <Link
          href={vendorHref(p.vendor_id)}
          className="inline-flex min-h-11 min-w-11 items-center text-muted-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
        >
          {p.vendor_email ?? "Not set"}
        </Link>
      ),
    },
    {
      header: "Customers",
      cell: (p) => <span className="tabular-nums">{p.customer_count}</span>,
      className: "text-right",
    },
    {
      header: "Stamps",
      cell: (p) => <span className="tabular-nums">{p.stamps_issued}</span>,
      className: "text-right",
    },
    {
      header: "Rewards",
      cell: (p) => <span className="tabular-nums">{p.rewards_redeemed}</span>,
      className: "text-right",
    },
    {
      header: "Health",
      cell: (p) => {
        const health: ProgramHealth = programHealth(
          {
            customer_count: p.customer_count,
            last_activity_at: p.last_activity_at,
            created_at: p.created_at,
          },
          now,
        );
        return <ProgramHealthBadge health={health} />;
      },
    },
    {
      header: "Last activity",
      cell: (p) => (
        <span className="text-muted-foreground">
          {p.last_activity_at ? formatDate(p.last_activity_at) : "Not set"}
        </span>
      ),
    },
  ];

  return <DataTable rows={rows} columns={columns} getRowKey={(p) => p.id} />;
}
