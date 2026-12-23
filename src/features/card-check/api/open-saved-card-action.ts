"use server";

import { z } from "zod";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { readDeviceProof, vendorIdSchema } from "@/lib/customer-proof";
import { allowAnonymousAction, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { STATUS_IDLE, type StatusState } from "../types";
import { joinAndBuildState } from "./join-card";

const holderSchema = z.object({
  phone: z.string().regex(/^\+65[3689]\d{7}$/),
});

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
    const token = await readDeviceProof(vendor.data);
    if (!token) return STATUS_IDLE;
    // Keyed on the token so the limit applies before any phone lookup.
    if (!(await allowAnonymousAction("card-open", token)))
      return { status: "error", message: RATE_LIMIT_MESSAGE };

    const supabase = await createServiceClient();
    const { data, error } = await supabase
      .from("cards")
      .select("phone, programs!inner(vendor_id)")
      .eq("card_token", token)
      .eq("programs.vendor_id", vendor.data)
      .maybeSingle();
    if (error) return STATUS_IDLE;
    const holder = holderSchema.safeParse(data);
    if (!holder.success) return STATUS_IDLE;

    // Never opts in: with no ticked box this only reads the consent state.
    const state = await joinAndBuildState({
      vendorId: vendor.data,
      phone: holder.data.phone,
      token,
      referralCode: null,
      optIn: false,
      shownShop: "",
    });
    return state.status === "found" ? state : STATUS_IDLE;
  } catch {
    return STATUS_IDLE;
  }
}
