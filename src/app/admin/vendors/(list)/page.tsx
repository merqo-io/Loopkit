import Form from "next/form";
import Link from "next/link";
import {
  AdminVendorList,
  formatDate,
  parseAdminVendorListParams,
  tierLabel,
  type AdminSearchParams,
  type DataTableColumn,
} from "@merqo/ui";
import { Badge } from "@merqo/ui/primitives";
import { requireAdmin } from "@/lib/admin";
import { listVendors, type AdminVendorListRow } from "@/lib/admin-vendors";
import { STALL_NAMES_NOTICE } from "@/lib/admin-stalls";
import { loadFailed } from "@/lib/load-failed";

export const revalidate = 0;

export const metadata = { title: "Vendors" };

const COLUMNS: DataTableColumn<AdminVendorListRow>[] = [
  {
    header: "Programs",
    cell: (v) => v.programCount,
    align: "end",
    className: "tabular-nums",
  },
  {
    header: "Needs a look",
    cell: (v) => {
      if (v.quietCount === 0) {
        return <span className="text-muted-foreground">Nothing</span>;
      }
      return v.quietCount === 1
        ? "1 quiet program"
        : `${v.quietCount} quiet programs`;
    },
  },
  {
    header: "Last activity",
    cell: (v) => (v.lastActivityAt ? formatDate(v.lastActivityAt) : "Never"),
    className: "text-muted-foreground",
  },
  {
    header: "Tier",
    cell: (v) =>
      v.isPro ? (
        <Badge variant="gold">{tierLabel("pro")}</Badge>
      ) : (
        <Badge variant="outline">{tierLabel("free")}</Badge>
      ),
  },
];

const DESCRIPTION =
  "Plans are managed in the merqo admin; the tier shown is the last one merqo pushed.";

export default async function AdminVendorsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  await requireAdmin();

  // LoopKit has no vendor health rule, so there is no status to filter by.
  const state = parseAdminVendorListParams(await searchParams, {
    statuses: [],
  });
  const result = await listVendors(state).catch(loadFailed);

  return (
    <AdminVendorList
      state={state}
      result={result}
      statuses={[]}
      columns={COLUMNS}
      description={
        result?.stallNamesFailed
          ? `${DESCRIPTION} ${STALL_NAMES_NOTICE} Search by email or ID.`
          : `${DESCRIPTION} Search by email, stall name or ID.`
      }
      LinkComponent={Link}
      FormComponent={Form}
    />
  );
}
