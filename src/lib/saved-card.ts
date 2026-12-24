import "server-only";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { readDeviceProof } from "@/lib/customer-proof";

export type SavedCard = { phone: string; token: string };

const holderSchema = z.object({
  phone: z.string().regex(/^\+65[3689]\d{7}$/),
});

/**
 * The card saved on this browser for a shop, with its holder's phone. Null
 * unless the browser holds the device marker: the token alone is printed on the
 * card. `admit` lets a caller rate limit on the token before the phone lookup.
 * The phone and token are for server use only. Throws when the lookup fails, so
 * an outage is not read as having no saved card.
 */
export async function readSavedCard(
  vendorId: string,
): Promise<SavedCard | null>;
export async function readSavedCard(
  vendorId: string,
  admit: (token: string) => Promise<boolean>,
): Promise<SavedCard | "limited" | null>;
export async function readSavedCard(
  vendorId: string,
  admit?: (token: string) => Promise<boolean>,
): Promise<SavedCard | "limited" | null> {
  const token = await readDeviceProof(vendorId);
  if (!token) return null;
  if (admit && !(await admit(token))) return "limited";

  const supabase = await createServiceClient();
  const { data, error } = await supabase
    .from("cards")
    .select("phone, programs!inner(vendor_id)")
    .eq("card_token", token)
    .eq("programs.vendor_id", vendorId)
    .maybeSingle();
  if (error) throw new Error("saved card lookup failed");
  const holder = holderSchema.safeParse(data);
  return holder.success ? { phone: holder.data.phone, token } : null;
}
