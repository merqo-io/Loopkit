import { ListSkeleton, PageContainer } from "@merqo/ui";
import { LoadingHeader } from "@/components/loading-header";

export default function ActivityLoading() {
  return (
    <PageContainer className="space-y-8">
      <LoadingHeader />
      <ListSkeleton rows={6} label="Loading activity" />
    </PageContainer>
  );
}
