import { DataTableSkeleton } from "@merqo/ui";
import { ADMIN_MAIN } from "@/app/admin/admin-main";
import { LoadingHeader } from "@/components/loading-header";

/** Shaped like the admin list pages: header, then one table. */
export function AdminLoadingShell({ rows = 6 }: { rows?: number }) {
  return (
    <main className={`${ADMIN_MAIN} space-y-8`}>
      <LoadingHeader description={false} />
      <DataTableSkeleton rows={rows} />
    </main>
  );
}
