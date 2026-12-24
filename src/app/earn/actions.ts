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
import { readSavedCard } from "@/lib/saved-card";
import { verifyStampToken } from "@/lib/stamp-token";

export type EarnState = {
  status: "idle" | "error" | "success";
  message?: string;
  stampCount?: number;
  stampsRequired?: number;
  rewardText?: string;
  marketingSaveFailed?: boolean;
  vendorId?: string;
  /** The one-tap claim cannot proceed, so the phone form is needed. */
  fallback?: boolean;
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
  "Open your saved card or paste its card token. If you cannot access it, ask the shop to recover your card. If this link opened inside another app, open it in your usual browser.";
const failed: EarnState = {
  status: "error",
  message: "Something went wrong. Please try again.",
};
const limited: EarnState = { status: "error", message: RATE_LIMIT_MESSAGE };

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
    return { ok: false, state: limited };
  return { ok: true, phone: normalized.phone };
}

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>;
type RpcReply = PromiseLike<{
  data: unknown;
  error: { message: string } | null;
}>;
type Claimant = { phone: string; name: string | null; token: string | null };

// What differs between an order link and a counter code.
type EarnLink = {
  resolveVendor: (db: ServiceClient) => RpcReply;
  unresolved: string;
  claim: (db: ServiceClient, claimant: Claimant) => RpcReply;
  claimError: (message: string, oneTap: boolean) => EarnState;
};

// A second person sharing the browser must not be refused because of the
// first person's cookie, so the saved token only goes with the saved phone.
async function typedToken(
  vendorId: string,
  phone: string,
  code: string,
  anotherNumber: boolean,
): Promise<string | null> {
  if (code) return code;
  if (!anotherNumber) return readCustomerProof(vendorId);
  const saved = await readSavedCard(vendorId);
  return saved?.phone === phone ? saved.token : null;
}

async function claimTyped(
  link: EarnLink,
  input: { phone: string; name: string; token: string },
  formData: FormData,
): Promise<EarnState> {
  const admitted = await admitPhone(input.phone);
  if (!admitted.ok) return admitted.state;
  const { phone } = admitted;
  try {
    const db = await createServiceClient();
    const vendor = await link.resolveVendor(db);
    const vendorId = z.uuid().safeParse(vendor.data);
    if (vendor.error || !vendorId.success)
      return { status: "error", message: link.unresolved };
    const token = await typedToken(
      vendorId.data,
      phone,
      input.token,
      formData.get("mode") === "other",
    );
    const reply = await link.claim(db, {
      phone,
      name: input.name || null,
      token,
    });
    if (reply.error) return link.claimError(reply.error.message, false);
    return await finishClaim(
      vendorId.data,
      phone,
      reply.data,
      marketingOptedIn(formData) ? shownShopName(formData) : null,
    );
  } catch {
    return failed;
  }
}

// Takes nothing about the customer from the request: phone and token come from
// the device-proven saved card.
async function claimSaved(link: EarnLink): Promise<EarnState> {
  const unavailable: EarnState = {
    status: "error",
    message: recoveryMessage,
    fallback: true,
  };
  try {
    const db = await createServiceClient();
    const vendor = await link.resolveVendor(db);
    const vendorId = z.uuid().safeParse(vendor.data);
    if (vendor.error || !vendorId.success)
      return { status: "error", message: link.unresolved };
    const saved = await readSavedCard(vendorId.data, (token) =>
      allowAnonymousAction("earn", token),
    );
    if (saved === "limited") return limited;
    if (!saved) return unavailable;
    if (!(await allowAnonymousAction("earn", saved.phone))) return limited;
    const reply = await link.claim(db, { ...saved, name: null });
    if (reply.error)
      return reply.error.message === "customer proof required"
        ? unavailable
        : link.claimError(reply.error.message, true);
    return await finishClaim(vendorId.data, saved.phone, reply.data, null);
  } catch {
    return failed;
  }
}

async function finishClaim(
  vendorId: string,
  phone: string,
  data: unknown,
  optInShop: string | null,
): Promise<EarnState> {
  const result = resultSchema.safeParse(data);
  if (!result.success || result.data.vendor_id !== vendorId) return failed;
  await saveCustomerProof(vendorId, result.data.card_token);
  const marketingSaveFailed =
    optInShop !== null &&
    !(await recordEarnOptIn(
      vendorId,
      phone,
      result.data.card_token,
      optInShop,
    ));
  return {
    status: "success",
    stampCount: result.data.stamp_count,
    stampsRequired: result.data.stamps_required,
    rewardText: result.data.reward_text,
    marketingSaveFailed: marketingSaveFailed || undefined,
    vendorId,
  };
}

function orderLink(order: string): EarnLink {
  return {
    resolveVendor: (db) => db.rpc("qkit_earn_vendor", { p_order_id: order }),
    unresolved: "This link isn't valid.",
    claim: (db, { phone, name, token }) =>
      db.rpc("customer_qkit_earn_claim", {
        p_order_id: order,
        p_phone: phone,
        p_name: name,
        p_token: token,
      }),
    // A typed phone is unproven: a distinct message would reveal whether it is
    // registered.
    claimError: (message, oneTap) => {
      if (!oneTap) return { status: "error", message: recoveryMessage };
      // The holder is already proven, so any other error is not a lost card.
      return message === "order already claimed"
        ? {
            status: "error",
            message:
              "This order's stamp was already claimed with another number.",
          }
        : failed;
    },
  };
}

export async function claimEarnAction(
  _prev: EarnState,
  formData: FormData,
): Promise<EarnState> {
  if (formData.get("mode") === "saved") {
    const order = inputSchema.shape.order.safeParse(formData.get("order"));
    return order.success
      ? claimSaved(orderLink(order.data))
      : { status: "error", message: "This link isn't valid." };
  }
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
  return claimTyped(orderLink(input.data.order), input.data, formData);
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

function scanLink(stamp: { programId: string; nonce: string }): EarnLink {
  return {
    resolveVendor: (db) =>
      db.rpc("scan_stamp_vendor", { p_program: stamp.programId }),
    unresolved: scanMessages.inactive,
    claim: (db, { phone, name, token }) =>
      db.rpc("customer_scan_stamp_claim", {
        p_program: stamp.programId,
        p_nonce: stamp.nonce,
        p_phone: phone,
        p_name: name,
        p_token: token,
      }),
    claimError: scanClaimError,
  };
}

export async function claimScanAction(
  _prev: EarnState,
  formData: FormData,
): Promise<EarnState> {
  if (formData.get("mode") === "saved") {
    const t = scanInputSchema.shape.t.safeParse(formData.get("t"));
    if (!t.success) return { status: "error", message: scanMessages.invalid };
    const stamp = checkStampToken(t.data);
    return stamp.ok
      ? claimSaved(scanLink(stamp))
      : { status: "error", message: stamp.message };
  }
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
  return claimTyped(scanLink(stamp), input.data, formData);
}
