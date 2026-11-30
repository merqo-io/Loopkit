import { ListSkeleton } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-lg space-y-8 md:max-w-4xl">
      <LoadingHeader />
      <Skeleton className="size-16 rounded-full" aria-hidden="true" />
      <ListSkeleton rows={3} label="Loading profile" />
    </div>
  );
}
