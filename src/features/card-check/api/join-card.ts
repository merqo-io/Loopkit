import "server-only";

// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { saveCustomerProof } from "@/lib/customer-proof";
import type { StatusState } from "../types";
import { loadCardHistory } from "./card-history";
import { buildCardStatus } from "./card-status-builder";
import {
  creditReferralHost,
  isPendingReferralCredit,
  joinPayloadSchema,
  type VendorJoinRow,
} from "./join-payload";
import { syncMarketingConsent } from "./marketing-sync";

const JOIN_FAILED_MESSAGE =
  "We could not open a card with those details. Check the number or ask the shop for help.";

/**
 * Join (or re-open) a customer's cards at one shop and build the card view.
 * Callers validate input and rate limit first.
 */
export async function joinAndBuildState({
  vendorId,
  phone,
  token,
  referralCode,
  optIn,
  shownShop,
}: {
  vendorId: string;
  phone: string;
  token: string | null;
  referralCode: string | null;
  optIn: boolean;
  shownShop: string;
}): Promise<StatusState> {
  const supabase = await createServiceClient();
  const { data, error } = await supabase.rpc("customer_join", {
    p_vendor: vendorId,
    p_phone: phone,
    p_token: token,
    p_referral_code: referralCode,
  });
  // One message for every join failure, so it cannot reveal whether the phone is registered.
  if (error) return { status: "error", message: JOIN_FAILED_MESSAGE };
  const parsedPayload = joinPayloadSchema.safeParse(data);
  if (!parsedPayload.success)
    return { status: "error", message: "Could not read your card. Try again." };
  const payload = parsedPayload.data;
  const rows = payload.cards as VendorJoinRow[];
  if (rows.length === 0) {
    return { status: "none", message: "We could not find any rewards here." };
  }

  const proofToken = rows[0]!.card_token;
  await saveCustomerProof(vendorId, proofToken);
  const marketing = await syncMarketingConsent(
    { vendorId, phone, token: proofToken },
    optIn,
    shownShop,
  );
  const pendingCredit = payload.referral_credit;
  if (isPendingReferralCredit(pendingCredit)) {
    await creditReferralHost(pendingCredit);
  }

  return {
    status: "found",
    cards: await Promise.all(rows.map(buildCardStatus)),
    phone,
    vendorAvatarUrl: rows[0]?.vendor_avatar_url ?? null,
    marketing,
    history: await loadCardHistory(supabase, rows),
  };
}
