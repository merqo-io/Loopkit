import { Skeleton } from "@merqo/ui/primitives";

/** Placeholder for a `PageHeader`: eyebrow, title and optional description. */
export function LoadingHeader({
  eyebrow = true,
  description = true,
}: {
  eyebrow?: boolean;
  description?: boolean;
}) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {eyebrow && <Skeleton className="h-3 w-20" />}
      <Skeleton className="h-9 w-48 rounded-lg" />
      {description && <Skeleton className="h-4 w-64" />}
    </div>
  );
}
