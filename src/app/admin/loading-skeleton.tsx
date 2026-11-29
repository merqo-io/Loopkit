import { DataTableSkeleton, StatTileSkeleton } from "@merqo/ui";
import { cn } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

/**
 * Shared pieces for the admin routes' loading.tsx files, shaped like the
 * dashboard's skeleton: header, optional stat tiles, then one table.
 */
export function AdminLoadingShell({
  tiles = 0,
  rows = 6,
}: {
  tiles?: number;
  rows?: number;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-5 py-7">
      <LoadingHeader description={false} />
      {tiles > 0 && (
        <div
          className={cn(
            "grid grid-cols-2 gap-3",
            tiles === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-5",
          )}
        >
          {Array.from({ length: tiles }).map((_, i) => (
            <div key={i} data-testid="skeleton-tile">
              <StatTileSkeleton />
            </div>
          ))}
        </div>
      )}
      <DataTableSkeleton rows={rows} />
    </main>
  );
}
