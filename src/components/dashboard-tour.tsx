"use client";

import { usePathname, useRouter } from "next/navigation";
import { DashboardTour as SharedDashboardTour, useMediaQuery } from "@merqo/ui";

import { tourSteps } from "./tour-steps";

// Keep the seen marker request alive if the vendor leaves during the tour.
function markTourSeen(): Promise<void> {
  return fetch("/api/tour-seen", { method: "POST", keepalive: true })
    .then(() => undefined)
    .catch(() => undefined);
}

/**
 * loopkit's wiring for `@merqo/ui`'s `DashboardTour`: supplies this kit's
 * own step content, mark-seen action, and routing, while the tour mechanism
 * itself (driver.js lifecycle, floating replay button, popover styling) is
 * fully owned by the shared component.
 */
export function DashboardTour({ seen }: { seen: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  // Matches Tailwind sm: below 640px the nav links collapse behind the burger,
  // so the mobile step list spotlights that instead.
  const isMobile = useMediaQuery("(max-width: 639px)");

  return (
    <SharedDashboardTour
      steps={() => tourSteps(isMobile)}
      seen={seen}
      onFirstSeen={markTourSeen}
      isHomeRoute={pathname === "/dashboard"}
      navigateHome={() => router.push("/dashboard")}
      scopeClassName="loopkit-tour"
    />
  );
}
