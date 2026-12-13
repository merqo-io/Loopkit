import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function CounterLoading() {
  return (
    <PageContainer width="form" className="space-y-6">
      <LoadingHeader />
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <ListSkeleton rows={3} label="Loading counter" />
    </PageContainer>
  );
}
