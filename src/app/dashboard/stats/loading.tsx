import { StatTileSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function StatsLoading() {
  return (
    <PageContainer className="space-y-8">
      <LoadingHeader />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTileSkeleton label="Loading stats" />
        {Array.from({ length: 3 }).map((_, i) => (
          <StatTileSkeleton key={i} />
        ))}
      </div>
      <Skeleton className="h-48 w-full rounded-xl" aria-hidden="true" />
    </PageContainer>
  );
}
