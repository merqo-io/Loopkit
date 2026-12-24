import { z } from "zod";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { listDeviceProofs } from "@/lib/customer-proof";
import { getProgress } from "@/lib/engine";
import { getShopName } from "@/lib/shop-name";

export type SavedCard = { vendorId: string; shop: string; label: string };

// Parsing drops every other column, so nothing beyond these can reach a row.
const cardSchema = z.object({
  card_token: z.string(),
  stamp_count: z.number().nullable(),
  state: z.unknown(),
  programs: z.object({
    vendor_id: z.string(),
    name: z.string(),
    type: z.string(),
    config: z.unknown(),
    stamps_required: z.number(),
    reward_text: z.string(),
  }),
});

/**
 * The cards this browser can open. Read only, because it runs during a GET
 * render. An unreadable database yields an empty list.
 */
export async function loadSavedCards(): Promise<SavedCard[]> {
  const proofs = await listDeviceProofs();
  if (proofs.length === 0) return [];
  try {
    const supabase = await createServiceClient();
    const { data, error } = await supabase
      .from("cards")
      .select(
        "card_token, stamp_count, state, programs!inner(vendor_id, name, type, config, stamps_required, reward_text)",
      )
      .in(
        "card_token",
        proofs.map((proof) => proof.token),
      );
    if (error) {
      console.error("saved cards lookup failed", error.message);
      return [];
    }
    const rows = z.array(z.unknown()).parse(data);
    const byToken = new Map(
      rows.flatMap((row) => {
        const card = cardSchema.safeParse(row);
        return card.success ? [[card.data.card_token, card.data] as const] : [];
      }),
    );
    const cards = await Promise.all(
      proofs.map(async ({ vendorId, token }) => {
        const card = byToken.get(token);
        if (!card || card.programs.vendor_id !== vendorId) return null;
        const { label } = getProgress(
          card.programs,
          {
            state: card.state,
            stamp_count: card.stamp_count ?? 0,
            reward_count: 0,
          },
          new Date(),
        );
        const shop =
          (await getShopName(vendorId)) ??
          (card.programs.name.trim() || "Loyalty card");
        return { vendorId, shop, label };
      }),
    );
    return cards.filter((card) => card !== null);
  } catch (error) {
    console.error("saved cards lookup failed", (error as Error).message);
    return [];
  }
}
