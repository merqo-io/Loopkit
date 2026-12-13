import { ListSkeleton, PageContainer } from "@merqo/ui";
import { LoadingHeader } from "@/components/loading-header";

export default function ReferralsLoading() {
  return (
    <PageContainer width="form" className="space-y-8">
      <LoadingHeader />
      <ListSkeleton rows={3} label="Loading referrals" />
    </PageContainer>
  );
}
