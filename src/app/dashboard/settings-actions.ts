"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireVendor } from "@/features/auth";
import { isPro } from "@/lib/program";
import { createServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@merqo/ui/kit-api";

export type QkitEarnConfigResult = ActionResult<{
  enabled: boolean;
  programId: string | null;
}>;

// Vendor-owned setting: which stamp program (if any) earns a stamp when a
// customer completes a qkit order. Pro-gated, same tier check as the
// program-count limit (isPro from @/lib/program).
export async function saveQkitEarnConfigAction(
  formData: FormData,
): Promise<QkitEarnConfigResult> {
  const { user } = await requireVendor();
  const pro = await isPro();
  if (!pro) {
    return {
      success: false,
      error: "Qkit stamp earning is not available yet.",
    };
  }

  const enabled = formData.get("enabled") === "on";
  const programId = String(formData.get("program_id") ?? "");
  // qkit_earn_config.program_id is NOT NULL — a program must be picked
  // whether the vendor is turning the setting on or off.
  if (!programId) {
    return { success: false, error: "Pick a program first." };
  }

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("qkit_earn_config")
    .upsert(
      { vendor_id: user.id, program_id: programId, enabled },
      { onConflict: "vendor_id" },
    );
  if (error) {
    console.error("saveQkitEarnConfigAction failed", error.message);
    return { success: false, error: "Something went wrong." };
  }

  revalidatePath("/dashboard/profile");
  return { success: true, enabled, programId };
}

export type CustomerNotifySettingsResult = ActionResult<{ enabled: boolean }>;

// Vendor-owned setting: whether redeemAction's customer redemption
// confirmation (notifyCustomerByPhone) fires on this vendor's redemptions.
// Not Pro-gated — every vendor's customers may already have a standing
// merqo Telegram connection via qkit. Same upsert-on-vendor_id shape as
// saveQkitEarnConfigAction above.
export async function saveCustomerNotifySettingsAction(
  formData: FormData,
): Promise<CustomerNotifySettingsResult> {
  const { user } = await requireVendor();
  const enabled = formData.get("enabled") === "on";

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("vendor_notify_settings")
    .upsert(
      { vendor_id: user.id, customer_telegram_notify_enabled: enabled },
      { onConflict: "vendor_id" },
    );
  if (error) {
    console.error("saveCustomerNotifySettingsAction failed", error.message);
    return { success: false, error: "Something went wrong." };
  }

  revalidatePath("/dashboard/profile");
  return { success: true, enabled };
}

const qkitRewardCodeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("percent"),
    value: z.coerce.number().min(1).max(100).multipleOf(0.01),
  }),
  z.object({
    kind: z.literal("fixed"),
    value: z.coerce.number().gt(0).max(100000).multipleOf(0.01),
  }),
]);

// Free for every vendor; "none" clears both columns, which the DB check ties together.
export async function saveQkitRewardCodeAction(
  formData: FormData,
): Promise<ActionResult> {
  const { user } = await requireVendor();
  const parsed = qkitRewardCodeSchema.safeParse({
    kind: formData.get("kind"),
    value: formData.get("value"),
  });
  if (!parsed.success) {
    return { success: false, error: "Enter a valid value for the code." };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.from("vendor_notify_settings").upsert(
    {
      vendor_id: user.id,
      qkit_code_kind: parsed.data.kind === "none" ? null : parsed.data.kind,
      qkit_code_value: parsed.data.kind === "none" ? null : parsed.data.value,
    },
    { onConflict: "vendor_id" },
  );
  if (error) {
    console.error("saveQkitRewardCodeAction failed", error.message);
    return { success: false, error: "Something went wrong." };
  }

  revalidatePath("/dashboard/profile");
  return { success: true };
}
