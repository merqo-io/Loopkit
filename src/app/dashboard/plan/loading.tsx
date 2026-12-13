import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function PlanLoading() {
  return (
    <PageContainer width="form" className="space-y-7">
      <LoadingHeader />
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <ListSkeleton rows={2} label="Loading plan" />
    </PageContainer>
  );
}
