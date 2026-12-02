"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { qrSvg } from "@merqo/ui";
import type { ActionResult } from "@merqo/ui/kit-api";
import { requireVendor } from "@/features/auth";
import { createServerClient } from "@/lib/supabase/server";
import { allowVendorAction } from "@/lib/rate-limit";
import { signStampToken, STAMP_TOKEN_TTL_SECONDS } from "@/lib/stamp-token";

export type StampQrResult = ActionResult<{
  svg: string;
  expiresAt: number;
}>;

export async function mintStampQrAction(
  programId: string,
): Promise<StampQrResult> {
  const { user } = await requireVendor();
  const id = z.uuid().safeParse(programId);
  if (!id.success) return { success: false, error: "Program not found." };
  if (!(await allowVendorAction("stamp-qr", user.id, 120, 600))) {
    return {
      success: false,
      error: "Too many codes. Wait a minute and try again.",
    };
  }

  const supabase = await createServerClient();
  const { data: program } = await supabase
    .from("programs")
    .select("id")
    .eq("id", id.data)
    .eq("active", true)
    .eq("type", "stamp")
    .maybeSingle();
  if (!program) {
    return { success: false, error: "This card can't take stamp codes." };
  }

  try {
    const h = await headers();
    const origin =
      process.env.NEXT_PUBLIC_BASE_URL ??
      `https://${h.get("x-forwarded-host") ?? h.get("host")}`;
    const token = signStampToken(id.data);
    const svg = await qrSvg(`${origin}/earn?t=${token}`);
    return {
      success: true,
      svg,
      expiresAt: Date.now() + STAMP_TOKEN_TTL_SECONDS * 1000,
    };
  } catch (error) {
    console.error("mintStampQrAction failed", (error as Error).message);
    return { success: false, error: "Could not make the code. Try again." };
  }
}

const cooldownSchema = z.object({
  programId: z.uuid(),
  minutes: z.coerce.number().int().min(5).max(1440),
});

export async function saveScanCooldownAction(
  formData: FormData,
): Promise<ActionResult> {
  await requireVendor();
  const parsed = cooldownSchema.safeParse({
    programId: formData.get("program_id"),
    minutes: formData.get("minutes"),
  });
  if (!parsed.success) {
    return { success: false, error: "Pick a wait of at least 5 minutes." };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.rpc("set_scan_cooldown", {
    p_program: parsed.data.programId,
    p_minutes: parsed.data.minutes,
  });
  if (error) {
    console.error("saveScanCooldownAction failed", error.message);
    return { success: false, error: "Something went wrong. Try again." };
  }
  revalidatePath("/dashboard/counter");
  return { success: true };
}
