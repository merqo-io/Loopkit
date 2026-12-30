import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { postMerqo } from "@/lib/merqo-customer-notify";
import { createServiceClient } from "@/lib/supabase/server";

const statusSchema = z.object({ ok: z.literal(true), linked: z.boolean() });
const tokenSchema = z.object({ deep_link: z.url() });

export type TelegramLinkStatus = "linked" | "unlinked" | "unknown";

/** Null on any failure: merqo is optional to the page that asks. */
async function askMerqo(
  path: string,
  body: Record<string, unknown>,
): Promise<unknown> {
  try {
    const res = await postMerqo(path, body);
    if (!res?.ok) {
      console.error("vendor telegram: merqo call failed", path, res?.status);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.error("vendor telegram: merqo call failed", path, err);
    return null;
  }
}

/** Anything short of a clear answer is "unknown", never "linked". */
export async function getTelegramLinkStatus(
  vendorId: string,
): Promise<TelegramLinkStatus> {
  const parsed = statusSchema.safeParse(
    await askMerqo("/api/merqo/vendor-connect-status", {
      vendor_id: vendorId,
    }),
  );
  if (!parsed.success) return "unknown";
  return parsed.data.linked ? "linked" : "unlinked";
}

export async function mintTelegramDeepLink(
  vendorId: string,
): Promise<string | null> {
  const parsed = tokenSchema.safeParse(
    await askMerqo("/api/merqo/vendor-connect-token", {
      vendor_id: vendorId,
      kit_slug: "loopkit",
    }),
  );
  return parsed.success ? parsed.data.deep_link : null;
}

type MerqoTelegramSchema = {
  merqo: {
    Tables: {
      vendor_telegram: {
        Row: { vendor_id: string };
        Insert: { vendor_id: string };
        Update: { vendor_id?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

/**
 * merqo has no unlink route for kits, so this deletes the shared row directly.
 * The service client bypasses RLS: pass only the signed-in vendor's id.
 */
export async function unlinkTelegram(vendorId: string): Promise<boolean> {
  const service =
    (await createServiceClient()) as unknown as SupabaseClient<MerqoTelegramSchema>;
  const { error } = await service
    .schema("merqo")
    .from("vendor_telegram")
    .delete()
    .eq("vendor_id", vendorId);
  if (error) console.error("unlinkTelegram failed", error.message);
  return !error;
}
