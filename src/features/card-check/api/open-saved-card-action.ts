"use server";

import { vendorIdSchema } from "@/lib/customer-proof";
import { allowAnonymousAction, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { readSavedCard } from "@/lib/saved-card";
import { STATUS_IDLE, type StatusState } from "../types";
import { joinAndBuildState } from "./join-card";

/**
 * Re-open the cards saved on this device without a typed phone. Every failure
 * returns the idle state, so the page shows its normal form with no error.
 */
export async function openSavedCardAction(
  vendorId: string,
): Promise<StatusState> {
  try {
    const vendor = vendorIdSchema.safeParse(vendorId);
    if (!vendor.success) return STATUS_IDLE;
    // Keyed on the token so the limit applies before any phone lookup.
    const saved = await readSavedCard(vendor.data, (token) =>
      allowAnonymousAction("card-open", token),
    );
    if (saved === "limited")
      return { status: "error", message: RATE_LIMIT_MESSAGE };
    if (!saved) return STATUS_IDLE;

    // Never opts in: with no ticked box this only reads the consent state.
    const state = await joinAndBuildState({
      vendorId: vendor.data,
      phone: saved.phone,
      token: saved.token,
      referralCode: null,
      optIn: false,
      shownShop: "",
    });
    return state.status === "found" ? state : STATUS_IDLE;
  } catch {
    return STATUS_IDLE;
  }
}
