"use server";

import { qrSvg } from "@merqo/ui";
import type { ActionResult } from "@merqo/ui/kit-api";
import { requireVendor } from "@/features/auth";
import {
  mintTelegramDeepLink,
  unlinkTelegram,
} from "@/lib/merqo-vendor-telegram";
import { allowVendorAction, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

export async function connectTelegram(): Promise<
  ActionResult<{ deepLink: string; qrSvgMarkup: string }>
> {
  const { user } = await requireVendor();
  if (!(await allowVendorAction("telegram-link", user.id, 5, 60))) {
    return { success: false, error: RATE_LIMIT_MESSAGE };
  }
  const deepLink = await mintTelegramDeepLink(user.id);
  if (!deepLink) {
    return {
      success: false,
      error: "Could not create a Telegram link. Try again.",
    };
  }
  return { success: true, deepLink, qrSvgMarkup: await qrSvg(deepLink) };
}

export async function disconnectTelegram(): Promise<ActionResult> {
  // The vendor id comes only from the session: unlinking bypasses RLS.
  const { user } = await requireVendor();
  if (!(await unlinkTelegram(user.id))) {
    return {
      success: false,
      error: "Could not disconnect Telegram. Try again.",
    };
  }
  return { success: true };
}
