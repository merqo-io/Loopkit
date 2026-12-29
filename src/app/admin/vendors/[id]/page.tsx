import Link from "next/link";
import { notFound } from "next/navigation";
import {
  adminActivityHref,
  AdminVendorPage,
  formatDate,
  tierLabel,
  type AdminKeyFact,
} from "@merqo/ui";
import { ProgramsPanel } from "@/app/admin/vendors/[id]/programs-panel";
import { requireAdmin } from "@/lib/admin";
import { loadVendor, type VendorDetail } from "@/lib/admin-vendors";
import { admin, LEGACY_ACTIONS } from "@/lib/admin-manifest";
import { STALL_NAMES_NOTICE } from "@/lib/admin-stalls";
import { loadFailed } from "@/lib/load-failed";

export const revalidate = 0;

export const metadata = { title: "Vendor" };

function keyFacts(vendor: VendorDetail): AdminKeyFact[] {
  const active = vendor.programs.filter((p) => p.active).length;
  return [
    { label: "Plan", value: tierLabel(vendor.isPro ? "pro" : "free") },
    {
      label: "Programs",
      value: `${vendor.programs.length} in total, ${active} active`,
    },
    // A person in two programs holds two cards, so this is not a head count.
    { label: "Cards, one per customer per program", value: vendor.cardCount },
    { label: "Stamps issued", value: vendor.stampsIssued },
    { label: "Rewards redeemed", value: vendor.rewardsRedeemed },
    {
      label: "Last activity",
      value: vendor.lastActivityAt
        ? formatDate(vendor.lastActivityAt)
        : "Not set",
    },
  ];
}

// The same rule as the vendor list's "Needs a look" column, so the two agree.
function quietAttention(vendor: VendorDetail) {
  return vendor.programs
    .filter((p) => p.active && p.health === "quiet")
    .map((p) => ({
      id: p.id,
      title: `${p.name} is quiet`,
      detail: "No recent stamps or rewards.",
      href: `/admin/programs/${p.id}`,
    }));
}

function vendorPanels(vendor: VendorDetail) {
  const programs = {
    title: "Programs",
    content: <ProgramsPanel programs={vendor.programs} />,
  };
  // The shared page has no description slot, and all six facts are taken.
  if (!vendor.stallNamesFailed) return [programs];
  const notice = {
    title: "Stall name",
    content: <p role="status">{STALL_NAMES_NOTICE}</p>,
  };
  return [notice, programs];
}

export default async function AdminVendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await params;
  const vendor = await loadVendor(id).catch(loadFailed);
  if (vendor === undefined) notFound();

  return (
    <AdminVendorPage
      manifest={admin}
      legacyActions={LEGACY_ACTIONS}
      vendor={
        vendor && {
          name: vendor.name,
          email: vendor.email,
          facts: keyFacts(vendor),
          attention: quietAttention(vendor),
          activity: vendor.activity,
        }
      }
      panels={vendor ? vendorPanels(vendor) : []}
      activityHref={adminActivityHref("/admin/activity", {
        action: null,
        from: null,
        to: null,
        page: 1,
        vendor: id,
      })}
      LinkComponent={Link}
    />
  );
}
