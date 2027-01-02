"use client";

import { usePathname } from "next/navigation";
import {
  DashboardNav as SharedDashboardNav,
  FestiveBackdrop,
  FestiveMotif,
  FestiveStrip,
  getSwitchKits,
  TierChip,
} from "@merqo/ui";
import { LayoutList } from "lucide-react";
import { Wordmark } from "@/components/landing/wordmark";
import {
  ACCOUNT_MENU_HELP,
  submitAccountFeedback,
} from "@/lib/account-menu-config";

type Tier = "free" | "pro";

const LINKS = [
  { href: "/dashboard/counter", label: "Counter" },
  { href: "/dashboard/customers", label: "Customers" },
  { href: "/dashboard/activity", label: "Activity" },
  { href: "/dashboard/stats", label: "Stats" },
];

function isActive(path: string, href: string): boolean {
  return path === href || path.startsWith(`${href}/`);
}

/** Stable anchor id for the onboarding tour, e.g. "/dashboard/customers" → "nav-customers". */
function tourAnchor(href: string): string {
  return `nav-${href.split("/").pop()}`;
}

/**
 * Customers read the counter screen and its poster is printed, so it carries no
 * decoration. It shares the dashboard layout, which does not re-render on
 * navigation, so the path is read on the client; it is also right in the server
 * HTML.
 */
function useIsPlainPage(): boolean {
  return isActive(usePathname(), "/dashboard/counter");
}

export function DashboardFestiveStrip({ now }: { now: string }) {
  return useIsPlainPage() ? null : <FestiveStrip now={now} />;
}

export function DashboardFestiveBackdrop({ now }: { now: string }) {
  return useIsPlainPage() ? null : <FestiveBackdrop now={now} />;
}

/**
 * Dashboard sticky-header row: composes @merqo/ui's DashboardNav (burger +
 * inline links) and AccountMenu (avatar dropdown, owning its own
 * Feedback/Get-help Sheet chrome internally). Keeps the same call-site
 * signature the old hand-rolled version had.
 */
export function DashboardNav({
  signOut,
  accountName,
  avatarUrl,
  tier,
  now,
}: {
  signOut: () => Promise<void>;
  accountName: string;
  avatarUrl: string | null;
  tier: Tier;
  /** Server instant, so the ornament is in the server HTML. */
  now?: string;
}) {
  const path = usePathname();
  const plain = useIsPlainPage();

  return (
    <SharedDashboardNav
      textSizeKey="loopkit:scale:dashboard"
      festiveSwitch
      wordmark={
        // The ornament sits beside the link so the hover fade leaves it alone.
        <span className="relative flex shrink-0">
          <a
            href="/dashboard"
            aria-label="LoopKit dashboard home"
            className="rounded-sm outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Wordmark className="text-3xl" />
          </a>
          {plain ? null : <FestiveMotif now={now} />}
        </span>
      }
      navLinks={LINKS}
      isActiveHref={(href) => isActive(path, href)}
      tourAnchor={tourAnchor}
      vendor={{
        name: accountName,
        avatarUrl: avatarUrl ?? undefined,
        tier,
        subtitle: accountName,
      }}
      signOutAction={signOut}
      extraLink={{ href: "/setup", label: "Programs", icon: LayoutList }}
      showPlanItem
      tierBadge={<TierChip tier={tier} />}
      switchKits={getSwitchKits("loopkit")}
      getHelp={ACCOUNT_MENU_HELP}
      onFeedbackSubmit={submitAccountFeedback}
      showNps
    />
  );
}
