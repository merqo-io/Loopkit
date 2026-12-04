import { describe, expect, it } from "vitest";
import { pricedMenuItems, toRewardCodeCurrent } from "./qkit-booths";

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
