import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

export type QkitBoothOption = {
  id: string;
  name: string;
  items: { id: string; name: string }[];
};

export type QkitRewardCodeCurrent =
  | { kind: "percent" | "fixed"; value: number }
  | { kind: "free_item"; boothId: string; itemId: string };

type RewardCodeColumns = {
  qkit_code_kind: string | null;
  qkit_code_value: number | null;
  qkit_code_booth_id: string | null;
  qkit_code_item_id: string | null;
};

export function toRewardCodeCurrent(
  row: RewardCodeColumns | null,
): QkitRewardCodeCurrent | null {
  if (!row) return null;
  if (
    row.qkit_code_kind === "free_item" &&
    row.qkit_code_booth_id &&
    row.qkit_code_item_id
  ) {
    return {
      kind: "free_item",
      boothId: row.qkit_code_booth_id,
      itemId: row.qkit_code_item_id,
    };
  }
  if (
    (row.qkit_code_kind === "percent" || row.qkit_code_kind === "fixed") &&
    row.qkit_code_value !== null
  ) {
    return { kind: row.qkit_code_kind, value: row.qkit_code_value };
  }
  return null;
}

type QkitBoothRow = {
  id: string;
  vendor_id: string;
  name: string;
  menu_items: unknown;
  created_at: string;
};

type QkitSchema = {
  qkit: {
    Tables: {
      booths: {
        Row: QkitBoothRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

const menuItemSchema = z.object({
  id: z.string().min(1).max(200),
  name: z.string(),
  price_cents: z.number().int().positive(),
});

/**
 * A booth's priced menu items. qkit stores menu_items as free-form JSONB, so
 * rows that do not parse as an item with a price are skipped rather than
 * failing the whole list.
 */
export function pricedMenuItems(menuItems: unknown) {
  if (!Array.isArray(menuItems)) return [];
  return menuItems.flatMap((raw) => {
    const parsed = menuItemSchema.safeParse(raw);
    return parsed.success
      ? [{ id: parsed.data.id, name: parsed.data.name }]
      : [];
  });
}

/**
 * The vendor's own qkit booths. qkit.booths is also publicly readable for
 * active booths, so the vendor_id filter is what scopes the list; qkit
 * re-validates the booth and item when the code is issued.
 */
export async function listVendorQkitBooths<
  Db,
  SchemaName extends string & Exclude<keyof Db, "__InternalSupabase">,
>(
  supabase: SupabaseClient<Db, SchemaName>,
  vendorId: string,
): Promise<QkitBoothOption[]> {
  const qkitClient = supabase as unknown as SupabaseClient<QkitSchema, "qkit">;
  const { data, error } = await qkitClient
    .schema("qkit")
    .from("booths")
    .select("id, vendor_id, name, menu_items")
    .eq("vendor_id", vendorId)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("listVendorQkitBooths failed", error.message);
    return [];
  }
  return (data ?? []).map((booth) => ({
    id: booth.id,
    name: booth.name,
    items: pricedMenuItems(booth.menu_items),
  }));
}
