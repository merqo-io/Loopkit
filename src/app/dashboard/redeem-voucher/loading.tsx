import { ListSkeleton } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { LoadingHeader } from "@/components/loading-header";

export default function RedeemVoucherLoading() {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <LoadingHeader />
      <Skeleton className="h-20 w-full rounded-xl" aria-hidden="true" />
      <ListSkeleton rows={1} label="Loading voucher" />
    </div>
  );
}
