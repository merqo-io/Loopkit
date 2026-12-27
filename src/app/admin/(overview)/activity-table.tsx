"use client";

import Link from "next/link";
import { DataTable, type DataTableColumn, formatDateTime } from "@merqo/ui";
import type { ActivityRow } from "@/lib/admin-data";
import { vendorHref } from "@/lib/admin-stalls";

const KIND_LABELS: Record<string, string> = {
  stamp: "Stamp",
  redeem: "Reward redeemed",
  visit: "Visit",
  win: "Win",
  adjust: "Stamp adjustment",
};

const LINK =
  "inline-flex min-h-11 min-w-11 items-center underline decoration-border underline-offset-4 hover:decoration-foreground";

const COLUMNS: DataTableColumn<ActivityRow>[] = [
  {
    header: "What happened",
    cell: (e) => KIND_LABELS[e.kind] ?? e.kind,
    className: "font-medium whitespace-nowrap",
  },
  {
    header: "Program",
    // Keeps a long name from wrapping to one word a line on a phone.
    className: "min-w-40",
    cell: (e) =>
      e.program_id ? (
        <Link href={`/admin/programs/${e.program_id}`} className={LINK}>
          {e.program_name ?? "Not set"}
        </Link>
      ) : (
        "Not set"
      ),
  },
  {
    header: "Shop",
    className: "min-w-40",
    cell: (e) =>
      e.vendor_id ? (
        <Link href={vendorHref(e.vendor_id)} className={LINK}>
          {e.shop_name ?? "View shop"}
        </Link>
      ) : (
        "Not set"
      ),
  },
  { header: "Customer", cell: (e) => e.phone ?? "Not set" },
  {
    header: "When",
    cell: (e) => formatDateTime(e.created_at),
    className: "text-muted-foreground whitespace-nowrap",
  },
];

// Column cells are functions, so the table is a client boundary that takes only
// the serializable rows.
export function ActivityTable({ rows }: { rows: ActivityRow[] }) {
  return <DataTable rows={rows} columns={COLUMNS} getRowKey={(e) => e.id} />;
}
