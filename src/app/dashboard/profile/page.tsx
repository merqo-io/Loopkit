import { Suspense } from "react";
import { requireVendor } from "@/features/auth";
import { PageHeader, PageContainer } from "@merqo/ui";
import { Skeleton } from "@merqo/ui/primitives";
import { getVendorProfile } from "@/lib/vendor";
import { createServerClient } from "@/lib/supabase/server";
import { getOrCreateVendorProfile } from "@/lib/merqo-vendor-profile";
import { ProfileForm } from "@/app/dashboard/profile/profile-form";
import { TelegramAlerts } from "@/app/dashboard/profile/telegram-alerts";
import { listPrograms } from "@/lib/program";
import { QkitEarnSettings } from "@/app/dashboard/qkit-earn-settings";
import { QkitRewardCodeSettings } from "@/app/dashboard/qkit-reward-code-settings";
import { listVendorQkitBooths, toRewardCodeCurrent } from "@/lib/qkit-booths";
import { CustomerNotifySettings } from "@/app/dashboard/customer-notify-settings";
import type { SocialLinks } from "@/lib/types";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { user } = await requireVendor();
  const rawDisplayName = user.user_metadata?.display_name;
  const displayName = typeof rawDisplayName === "string" ? rawDisplayName : "";
  const profile = await getVendorProfile();

  const supabase = await createServerClient();
  const [programs, qkitEarnConfigResult, notifySettingsResult, qkitBooths] =
    await Promise.all([
      listPrograms(),
      supabase
        .from("qkit_earn_config")
        .select("program_id, enabled")
        .eq("vendor_id", user.id)
        .maybeSingle(),
      supabase
        .from("vendor_notify_settings")
        .select(
          "customer_telegram_notify_enabled, qkit_code_kind, qkit_code_value, qkit_code_booth_id, qkit_code_item_id",
        )
        .eq("vendor_id", user.id)
        .maybeSingle(),
      listVendorQkitBooths(supabase, user.id),
    ]);
  const qkitEarnConfig = qkitEarnConfigResult.data;
  const qkitPrograms = programs.filter(
    (prog) => prog.type === "stamp" && prog.active,
  );
  // Mirrors qkit_earn_resolve_program: with no saved row the oldest active
  // stamp program is already on.
  const defaultProgram = qkitPrograms[0];
  let qkitCurrent: { programId: string; enabled: boolean } | null = null;
  if (qkitEarnConfig) {
    qkitCurrent = {
      programId: qkitEarnConfig.program_id,
      enabled: qkitEarnConfig.enabled,
    };
  } else if (defaultProgram) {
    qkitCurrent = { programId: defaultProgram.id, enabled: true };
  }
  const notifySettings = notifySettingsResult.data;
  // Same cross-schema, degrade-to-empty-on-failure pattern as /setup's page
  // (src/app/setup/page.tsx) — social links are a nice-to-have, not worth
  // hard-failing the whole profile page over a merqo hiccup.
  let socialLinks: SocialLinks = {};
  try {
    const vendorProfile = await getOrCreateVendorProfile(
      supabase,
      user.id,
      profile.name,
    );
    socialLinks = vendorProfile.social_links as SocialLinks;
  } catch (err) {
    console.error(
      "profile: shared vendor profile read failed",
      err instanceof Error ? err.message : err,
    );
  }

  return (
    <PageContainer width="form" className="space-y-8">
      <PageHeader responsive eyebrow="Your account" title="Profile">
        Your stall name, social links, profile icon, how we address you, your
        sign-in password, and the tools LoopKit connects to. Each section saves
        on its own.
      </PageHeader>
      <ProfileForm
        vendorId={user.id}
        email={user.email ?? ""}
        name={profile.name}
        avatarUrl={user.user_metadata?.avatar_url ?? null}
        displayName={displayName}
        socialLinks={socialLinks}
        alerts={
          // Streamed so a slow merqo never holds up the rest of the page.
          <Suspense fallback={<Skeleton className="h-32 w-full rounded-lg" />}>
            <TelegramAlerts vendorId={user.id} />
          </Suspense>
        }
      />
      <section id="integrations" className="space-y-8">
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            QKit integration
          </h2>
          <QkitEarnSettings
            programs={qkitPrograms.map((prog) => ({
              id: prog.id,
              name: prog.name,
            }))}
            current={qkitCurrent}
          />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            QKit reward code
          </h2>
          <QkitRewardCodeSettings
            current={toRewardCodeCurrent(notifySettings)}
            booths={qkitBooths.filter((booth) => booth.items.length > 0)}
          />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Customer notifications
          </h2>
          <CustomerNotifySettings
            current={
              notifySettings
                ? { enabled: notifySettings.customer_telegram_notify_enabled }
                : null
            }
          />
        </div>
      </section>
    </PageContainer>
  );
}
