import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";

export default function CustomersLoading() {
  return (
    <PageContainer className="space-y-8">
      <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-4 w-56" />
      </div>
      <Skeleton className="h-11 w-full rounded-xl" aria-hidden="true" />
      <ListSkeleton rows={6} label="Loading customers" />
    </PageContainer>
  );
}
