import { z } from "zod";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { listDeviceProofs } from "@/lib/customer-proof";
import { getProgress } from "@/lib/engine";
import { isCardExpired } from "@/lib/expiry";
import { getShopName } from "@/lib/shop-name";

export type SavedCard = { vendorId: string; shop: string; label: string };

// Parsing drops every other column, so nothing beyond these can reach a row.
const provenSchema = z.object({
  card_token: z.string(),
  phone: z.string(),
  programs: z.object({ vendor_id: z.string(), name: z.string() }),
});

const liveSchema = z.object({
  phone: z.string(),
  stamp_count: z.number().nullable(),
  state: z.unknown(),
  cycle_started_at: z.string().nullable(),
  programs: z.object({
    vendor_id: z.string(),
    name: z.string(),
    type: z.string(),
    config: z.unknown(),
    stamps_required: z.number(),
    reward_text: z.string(),
    expiry_days: z.number().nullable(),
  }),
});

type LiveCard = z.infer<typeof liveSchema>;

function parseRows<T>(schema: z.ZodType<T>, data: unknown): T[] {
  return z
    .array(z.unknown())
    .parse(data)
    .flatMap((row) => {
      const parsed = schema.safeParse(row);
      return parsed.success ? [parsed.data] : [];
    });
}

// A phone proven at one shop says nothing about its cards at another.
function holderKey(phone: string, vendorId: string) {
  return JSON.stringify([phone, vendorId]);
}

function cardLabel(card: LiveCard): string {
  const { programs: program, cycle_started_at: started } = card;
  // A malformed program config must cost its own label, not the whole list.
  try {
    const now = new Date();
    if (started && isCardExpired(started, program.expiry_days, now))
      return `${program.name}: Expired`;
    const { label } = getProgress(
      program,
      {
        state: card.state,
        stamp_count: card.stamp_count ?? 0,
        reward_count: 0,
      },
      now,
    );
    return `${program.name}: ${label}`;
  } catch {
    return "Open to see your card";
  }
}

function shopLabel(cards: LiveCard[]): string {
  if (cards.length === 0) return "No active card right now";
  return cards.length === 1 ? cardLabel(cards[0]!) : `${cards.length} cards`;
}

/**
 * One row per shop this browser can open. Read only, because it runs during a
 * GET render. An unreadable database yields an empty list.
 */
export async function loadSavedCards(): Promise<SavedCard[]> {
  const proofs = await listDeviceProofs();
  if (proofs.length === 0) return [];
  try {
    const supabase = await createServiceClient();
    const proven = await supabase
      .from("cards")
      .select("card_token, phone, programs!inner(vendor_id, name)")
      .in(
        "card_token",
        proofs.map((proof) => proof.token),
      );
    if (proven.error) throw new Error(proven.error.message);
    const byToken = new Map(
      parseRows(provenSchema, proven.data).map((card) => [
        card.card_token,
        card,
      ]),
    );
    const holders = proofs.flatMap(({ vendorId, token }) => {
      const card = byToken.get(token);
      return card && card.programs.vendor_id === vendorId
        ? [{ vendorId, phone: card.phone, programName: card.programs.name }]
        : [];
    });
    if (holders.length === 0) return [];

    // The proven card is the shop's oldest and its program may be retired, so
    // the label comes from what the same phone holds there now.
    const live = await supabase
      .from("cards")
      .select(
        "phone, stamp_count, state, cycle_started_at, programs!inner(vendor_id, name, type, config, stamps_required, reward_text, expiry_days)",
      )
      .in(
        "phone",
        holders.map((holder) => holder.phone),
      )
      .in(
        "programs.vendor_id",
        holders.map((holder) => holder.vendorId),
      )
      .eq("programs.active", true);
    if (live.error) throw new Error(live.error.message);
    const byHolder = new Map<string, LiveCard[]>();
    for (const card of parseRows(liveSchema, live.data)) {
      const key = holderKey(card.phone, card.programs.vendor_id);
      byHolder.set(key, [...(byHolder.get(key) ?? []), card]);
    }

    return await Promise.all(
      holders.map(async ({ vendorId, phone, programName }) => ({
        vendorId,
        shop:
          (await getShopName(vendorId)) ??
          (programName.trim() || "Loyalty card"),
        label: shopLabel(byHolder.get(holderKey(phone, vendorId)) ?? []),
      })),
    );
  } catch (error) {
    console.error("saved cards lookup failed", (error as Error).message);
    return [];
  }
}
