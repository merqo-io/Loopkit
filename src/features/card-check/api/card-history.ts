import "server-only";

// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import type { createServiceClient } from "@/lib/supabase/server";
import { isWonVisit } from "@/lib/metrics";
import type { CardVisit } from "../types";
import type { VendorJoinRow } from "./join-payload";

const HISTORY_LIMIT = 10;
const LABELS: Record<string, string> = {
  stamp: "Stamp added",
  visit: "Visit",
  win: "Reward won",
  redeem: "Reward used",
  adjust: "Corrected by the shop",
  regen: "New card started",
  points_reward_selected: "Points reward chosen",
  points_offset_applied: "Points discount used",
};

type HistoryEvent = { kind: string; delta: unknown; won: unknown };

function isPointsProgram(row: VendorJoinRow): boolean {
  return (
    (row.config as { variant?: unknown } | null | undefined)?.variant ===
    "points"
  );
}

function visitLabel(event: HistoryEvent, row: VendorJoinRow): string | null {
  if (!Object.hasOwn(LABELS, event.kind)) return null;
  if (isWonVisit({ kind: event.kind, payload: { won: event.won } }))
    return LABELS.win!;
  if (event.kind === "stamp" && isPointsProgram(row)) return "Points added";
  // adjust_stamp clamps the count at 0 but records the requested delta, so a
  // removal's number can overstate what the customer lost.
  if (event.kind === "adjust" && typeof event.delta === "number") {
    if (event.delta > 0) return `${LABELS.adjust}: +${event.delta}`;
    const unit = isPointsProgram(row) ? "points" : "stamps";
    return `${LABELS.adjust}: ${unit} removed`;
  }
  return LABELS[event.kind]!;
}

/**
 * Latest activity on the cards a proved customer_join returned. The history is
 * optional, so any failure yields an empty list and the card still opens.
 */
export async function loadCardHistory(
  supabase: Awaited<ReturnType<typeof createServiceClient>>,
  rows: VendorJoinRow[],
): Promise<CardVisit[]> {
  try {
    const cards = await supabase
      .from("cards")
      .select("id,card_token")
      .in(
        "card_token",
        rows.map((row) => row.card_token),
      );
    if (cards.error) throw cards.error;
    const rowByCardId = new Map(
      cards.data.map((card) => [
        card.id,
        rows.find((row) => row.card_token === card.card_token)!,
      ]),
    );
    if (rowByCardId.size === 0) return [];

    // Only these two payload keys are read: an adjustment's reason is private
    // staff text and must never leave the database for a customer view.
    const events = await supabase
      .from("stamp_events")
      .select(
        "id,card_id,kind,created_at,delta:payload->delta,won:payload->won",
      )
      .in("card_id", [...rowByCardId.keys()])
      .in("kind", Object.keys(LABELS))
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(HISTORY_LIMIT);
    if (events.error) throw events.error;

    return events.data.flatMap((event) => {
      const row = rowByCardId.get(event.card_id);
      const label = row && visitLabel(event, row);
      if (!label) return [];
      return [
        {
          id: event.id,
          label,
          programName: rows.length > 1 ? row.name : null,
          createdAt: event.created_at,
        },
      ];
    });
  } catch {
    console.error("[card-check] could not load recent visits");
    return [];
  }
}
