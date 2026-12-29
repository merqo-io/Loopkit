import { ADMIN_MAIN, DataTableSkeleton } from "@merqo/ui";
import { LoadingHeader } from "@/components/loading-header";

/** Shaped like the admin list pages: header, then one table. */
export function AdminLoadingShell({ rows = 6 }: { rows?: number }) {
  return (
    <main className={`${ADMIN_MAIN} space-y-8`}>
      {/* The loaded pages' PageHeader margin, so content does not move on load. */}
      <div className="mb-7">
        <LoadingHeader description={false} />
      </div>
      <DataTableSkeleton rows={rows} />
    </main>
  );
}
