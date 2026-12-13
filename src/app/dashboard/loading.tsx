import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function DashboardLoading() {
  return (
    <PageContainer className="space-y-8">
      <LoadingHeader eyebrow={false} />
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <ListSkeleton rows={5} />
    </PageContainer>
  );
}
