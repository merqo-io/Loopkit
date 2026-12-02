"use server";

import { z } from "zod";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { allowAnonymousAction, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import {
  customerTokenSchema,
  readCustomerProof,
  saveCustomerProof,
} from "@/lib/customer-proof";
import {
  MARKETING_CONSENT_VERSION,
  marketingOptedIn,
  shownShopName,
} from "@/lib/marketing-consent";
import { shownConsentWording } from "@/lib/shop-name";
import { verifyStampToken } from "@/lib/stamp-token";

export type EarnState = {
  status: "idle" | "error" | "success";
  message?: string;
  stampCount?: number;
  stampsRequired?: number;
  rewardText?: string;
  marketingSaveFailed?: boolean;
};

const inputSchema = z.object({
  order: z.uuid(),
  phone: z.string().max(30),
  name: z.string().trim().max(100),
  token: z.union([customerTokenSchema, z.literal("")]),
});
const scanInputSchema = z.object({
  t: z.string().min(1).max(600),
  phone: z.string().max(30),
  name: z.string().trim().max(100),
  token: z.union([customerTokenSchema, z.literal("")]),
});
const resultSchema = z.object({
  vendor_id: z.uuid(),
  card_token: customerTokenSchema,
  stamp_count: z.number().int().nonnegative(),
  stamps_required: z.number().int().positive(),
  reward_text: z.string(),
});
const recoveryMessage =
  "Open your saved card or paste its card token. If you cannot access it, ask the shop to recover your card.";

// Stores the wording the form showed; refuses when that shop name is stale.
async function recordEarnOptIn(
  vendorId: string,
  phone: string,
  token: string,
  shownShop: string,
): Promise<boolean> {
  const wording = await shownConsentWording(vendorId, shownShop);
  if (wording === null) return false;
  const supabase = await createServiceClient();
  const { error } = await supabase.rpc("customer_set_marketing_consent", {
    p_vendor: vendorId,
    p_phone: phone,
    p_token: token,
    p_granted: true,
    p_wording_version: MARKETING_CONSENT_VERSION,
    p_wording_text: wording,
    p_source: "earn",
  });
  return !error;
}

// Phone validation then the abuse limiter, so no DB work runs for a refused caller.
async function admitPhone(
  raw: string,
): Promise<{ ok: true; phone: string } | { ok: false; state: EarnState }> {
  const normalized = normalizePhone(raw);
  if (!normalized.ok)
    return {
      ok: false,
      state: {
        status: "error",
        message: "Enter a valid Singapore phone number.",
      },
    };
  if (!(await allowAnonymousAction("earn", normalized.phone)))
    return {
      ok: false,
      state: { status: "error", message: RATE_LIMIT_MESSAGE },
    };
  return { ok: true, phone: normalized.phone };
}

export async function claimEarnAction(
  _prev: EarnState,
  formData: FormData,
): Promise<EarnState> {
  const input = inputSchema.safeParse({
    order: formData.get("order"),
    phone: formData.get("phone"),
    name: formData.get("name") ?? "",
    token: formData.get("token") ?? "",
  });
  if (!input.success)
    return {
      status: "error",
      message: "Check the order link, name and saved card token.",
    };
  const normalized = await admitPhone(input.data.phone);
  if (!normalized.ok) return normalized.state;
  try {
    const supabase = await createServiceClient();
    const { data: vendor, error: vendorError } = await supabase.rpc(
      "qkit_earn_vendor",
      { p_order_id: input.data.order },
    );
    const vendorId = z.uuid().safeParse(vendor);
    if (vendorError || !vendorId.success)
      return { status: "error", message: "This link isn't valid." };
    const token = input.data.token || (await readCustomerProof(vendorId.data));
    const { data, error } = await supabase.rpc("customer_qkit_earn_claim", {
      p_order_id: input.data.order,
      p_phone: normalized.phone,
      p_name: input.data.name || null,
      p_token: token,
    });
    if (error) return { status: "error", message: recoveryMessage };
    const result = resultSchema.safeParse(data);
    if (!result.success || result.data.vendor_id !== vendorId.data)
      return {
        status: "error",
        message: "Something went wrong. Please try again.",
      };
    await saveCustomerProof(vendorId.data, result.data.card_token);
    const marketingSaveFailed = marketingOptedIn(formData)
      ? !(await recordEarnOptIn(
          vendorId.data,
          normalized.phone,
          result.data.card_token,
          shownShopName(formData),
        ))
      : false;
    return {
      status: "success",
      stampCount: result.data.stamp_count,
      stampsRequired: result.data.stamps_required,
      rewardText: result.data.reward_text,
      marketingSaveFailed: marketingSaveFailed || undefined,
    };
  } catch {
    return {
      status: "error",
      message: "Something went wrong. Please try again.",
    };
  }
}

const scanMessages = {
  invalid: "This stamp code isn't valid. Scan the code at the counter again.",
  expired: "This code has expired. Scan the code at the counter again.",
  inactive: "This stamp card isn't taking stamps right now.",
  duplicate: "You already collected a stamp with this code.",
} as const;

function scanClaimError(message: string): EarnState {
  const cooldown = /^scan_cooldown:(\d+)$/.exec(message);
  if (cooldown) {
    const minutes = Number(cooldown[1]);
    return {
      status: "error",
      message: `You already collected a stamp here. Come back in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
    };
  }
  if (message === "scan_duplicate")
    return { status: "error", message: scanMessages.duplicate };
  if (message === "program_inactive")
    return { status: "error", message: scanMessages.inactive };
  if (message === "customer proof required")
    return { status: "error", message: recoveryMessage };
  return {
    status: "error",
    message: "Something went wrong. Please try again.",
  };
}

function checkStampToken(
  token: string,
):
  | { ok: true; programId: string; nonce: string }
  | { ok: false; message: string } {
  try {
    const stamp = verifyStampToken(token);
    if (stamp.ok) return stamp;
    return { ok: false, message: scanMessages[stamp.reason] };
  } catch (error) {
    console.error(
      "claimScanAction token check failed",
      (error as Error).message,
    );
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

export async function claimScanAction(
  _prev: EarnState,
  formData: FormData,
): Promise<EarnState> {
  const input = scanInputSchema.safeParse({
    t: formData.get("t"),
    phone: formData.get("phone"),
    name: formData.get("name") ?? "",
    token: formData.get("token") ?? "",
  });
  if (!input.success)
    return {
      status: "error",
      message: "Check the stamp code, name and saved card token.",
    };
  const stamp = checkStampToken(input.data.t);
  if (!stamp.ok) return { status: "error", message: stamp.message };
  const normalized = await admitPhone(input.data.phone);
  if (!normalized.ok) return normalized.state;
  try {
    const supabase = await createServiceClient();
    const { data: vendor } = await supabase.rpc("scan_stamp_vendor", {
      p_program: stamp.programId,
    });
    const vendorId = z.uuid().safeParse(vendor);
    if (!vendorId.success)
      return { status: "error", message: scanMessages.inactive };
    const token = input.data.token || (await readCustomerProof(vendorId.data));
    const { data, error } = await supabase.rpc("customer_scan_stamp_claim", {
      p_program: stamp.programId,
      p_nonce: stamp.nonce,
      p_phone: normalized.phone,
      p_name: input.data.name || null,
      p_token: token,
    });
    if (error) return scanClaimError(error.message);
    const result = resultSchema.safeParse(data);
    if (!result.success || result.data.vendor_id !== vendorId.data)
      return {
        status: "error",
        message: "Something went wrong. Please try again.",
      };
    await saveCustomerProof(vendorId.data, result.data.card_token);
    const marketingSaveFailed = marketingOptedIn(formData)
      ? !(await recordEarnOptIn(
          vendorId.data,
          normalized.phone,
          result.data.card_token,
          shownShopName(formData),
        ))
      : false;
    return {
      status: "success",
      stampCount: result.data.stamp_count,
      stampsRequired: result.data.stamps_required,
      rewardText: result.data.reward_text,
      marketingSaveFailed: marketingSaveFailed || undefined,
    };
  } catch {
    return {
      status: "error",
      message: "Something went wrong. Please try again.",
    };
  }
}
