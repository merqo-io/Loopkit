import { ListSkeleton } from "@merqo/ui";
import { LoadingHeader } from "@/components/loading-header";

export default function ActivityLoading() {
  return (
    <div className="space-y-8">
      <LoadingHeader />
      <ListSkeleton rows={6} label="Loading activity" />
    </div>
  );
}
