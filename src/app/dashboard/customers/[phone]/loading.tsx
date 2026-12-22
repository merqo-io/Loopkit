import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function CustomerDetailLoading() {
  return (
    <PageContainer className="space-y-8">
      <LoadingHeader />
      <ListSkeleton rows={2} label="Loading customer" />
      <div className="space-y-3" aria-hidden="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </PageContainer>
  );
}
