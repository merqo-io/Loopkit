import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  listVendorQkitBooths,
  pricedMenuItems,
  toRewardCodeCurrent,
} from "./qkit-booths";

function clientReturning(result: { data: unknown; error: unknown }) {
  const eq = vi.fn(() => ({ order: vi.fn(async () => result) }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  const schema = vi.fn(() => ({ from }));
  return { client: { schema } as unknown as SupabaseClient, schema, eq };
}

describe("listVendorQkitBooths", () => {
  it("reads the vendor's qkit booths with only priced items", async () => {
    const { client, schema, eq } = clientReturning({
      data: [
        {
          id: "b1",
          vendor_id: "v1",
          name: "Main",
          menu_items: [{ id: "i1", name: "Latte", price_cents: 500 }],
        },
      ],
      error: null,
    });
    expect(await listVendorQkitBooths(client, "v1")).toEqual([
      { id: "b1", name: "Main", items: [{ id: "i1", name: "Latte" }] },
    ]);
    expect(schema).toHaveBeenCalledWith("qkit");
    expect(eq).toHaveBeenCalledWith("vendor_id", "v1");
  });

  it("returns an empty list when the read fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { client } = clientReturning({ data: null, error: { message: "x" } });
    expect(await listVendorQkitBooths(client, "v1")).toEqual([]);
    spy.mockRestore();
  });
});

describe("pricedMenuItems", () => {
  it("keeps only items with a positive price", () => {
    expect(
      pricedMenuItems([
        { id: "a", name: "Latte", price_cents: 550, available: true },
        { id: "b", name: "Water", price_cents: 0 },
        { id: "c", name: "Mystery" },
        "junk",
      ]),
    ).toEqual([{ id: "a", name: "Latte" }]);
  });

  it("returns nothing when menu_items is not an array", () => {
    expect(pricedMenuItems(null)).toEqual([]);
    expect(pricedMenuItems({})).toEqual([]);
  });
});

describe("toRewardCodeCurrent", () => {
  const base = {
    qkit_code_kind: null,
    qkit_code_value: null,
    qkit_code_booth_id: null,
    qkit_code_item_id: null,
  };

  it("maps a free item row", () => {
    expect(
      toRewardCodeCurrent({
        ...base,
        qkit_code_kind: "free_item",
        qkit_code_booth_id: "b1",
        qkit_code_item_id: "i1",
      }),
    ).toEqual({ kind: "free_item", boothId: "b1", itemId: "i1" });
  });

  it("maps a percent row and ignores an incomplete free item", () => {
    expect(
      toRewardCodeCurrent({
        ...base,
        qkit_code_kind: "percent",
        qkit_code_value: 15,
      }),
    ).toEqual({ kind: "percent", value: 15 });
    expect(
      toRewardCodeCurrent({ ...base, qkit_code_kind: "free_item" }),
    ).toBeNull();
    expect(toRewardCodeCurrent(null)).toBeNull();
  });
});
