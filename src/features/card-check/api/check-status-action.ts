"use server";

import {
  readCustomerProof,
  customerTokenSchema,
  vendorIdSchema,
} from "@/lib/customer-proof";
import { normalizePhone } from "@/lib/phone";
import { allowAnonymousAction, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { marketingOptedIn, shownShopName } from "@/lib/marketing-consent";
import type { StatusState } from "../types";
import { joinAndBuildState } from "./join-card";

type StatusInput = {
  phone: string;
  vendorId: string;
  referralCode: string;
  submittedProof: string;
};

function readStatusInput(
  formData: FormData,
): { ok: true; input: StatusInput } | { ok: false; state: StatusState } {
  const normalized = normalizePhone(String(formData.get("phone") ?? ""));
  if (!normalized.ok) {
    return {
      ok: false,
      state: {
        status: "error",
        message: "Enter a valid Singapore phone number.",
      },
    };
  }

  const vendorId = String(formData.get("vendor") ?? "");
  if (!vendorIdSchema.safeParse(vendorId).success) {
    return { ok: false, state: { status: "error", message: "Missing shop." } };
  }
  const referralCode = String(formData.get("ref") ?? "").trim();
  if (referralCode.length > 100) {
    return {
      ok: false,
      state: { status: "error", message: "Invalid referral link." },
    };
  }
  const submittedProof = String(formData.get("card_code") ?? "").trim();
  if (
    submittedProof &&
    !customerTokenSchema.safeParse(submittedProof).success
  ) {
    return {
      ok: false,
      state: {
        status: "error",
        message:
          "Enter the saved code from your card, or ask the shop to recover it.",
      },
    };
  }
  return {
    ok: true,
    input: { phone: normalized.phone, vendorId, referralCode, submittedProof },
  };
}

// Existing customers must prove possession before the database returns credentials.
async function checkStatusActionImpl(
  _prev: StatusState,
  formData: FormData,
): Promise<StatusState> {
  const read = readStatusInput(formData);
  if (!read.ok) return read.state;
  const { phone, vendorId, referralCode, submittedProof } = read.input;

  if (!(await allowAnonymousAction("card-check", phone)))
    return { status: "error", message: RATE_LIMIT_MESSAGE };
  const proof = submittedProof || (await readCustomerProof(vendorId));
  return joinAndBuildState({
    vendorId,
    phone,
    token: proof,
    referralCode: referralCode || null,
    optIn: marketingOptedIn(formData),
    shownShop: shownShopName(formData),
  });
}

export async function checkStatusAction(
  prev: StatusState,
  formData: FormData,
): Promise<StatusState> {
  try {
    return await checkStatusActionImpl(prev, formData);
  } catch {
    return { status: "error", message: "Could not read your card. Try again." };
  }
}
