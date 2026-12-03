import Link from "next/link";
import { Lock } from "lucide-react";

export const PLAN_HREF = "/dashboard/plan";

// The one lock treatment for Pro-only options: never a clickable tile or chip.
export function ProMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
      <Lock aria-hidden="true" className="size-3" />
      Pro
    </span>
  );
}

export function ProTeaserLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <ProMark />
      <span>{children}</span>
      <Link href={PLAN_HREF} className="font-medium text-primary underline">
        Unlock with Pro
      </Link>
    </p>
  );
}
