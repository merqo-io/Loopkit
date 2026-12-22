import { ListSkeleton, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function ProfileLoading() {
  return (
    <PageContainer width="form" className="space-y-8">
      <LoadingHeader />
      <Skeleton className="size-16 rounded-full" aria-hidden="true" />
      <ListSkeleton rows={3} label="Loading profile" />
    </PageContainer>
  );
}
