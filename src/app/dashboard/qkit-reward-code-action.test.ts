import { beforeEach, describe, expect, it, vi } from "vitest";

const upsertMock = vi.fn();
const listBoothsMock = vi.fn();

const BOOTH = "5b0f2b2e-6c1f-4e0a-8f6b-0c4f6d2f9a11";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth", () => ({
  requireVendor: vi.fn(async () => ({ user: { id: "vendor-1" } })),
}));
vi.mock("@/lib/program", () => ({ isPro: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(async () => ({
    from: () => ({ upsert: upsertMock }),
  })),
}));

vi.mock("@/lib/qkit-booths", () => ({
  listVendorQkitBooths: (...args: unknown[]) => listBoothsMock(...args),
}));

import { saveQkitRewardCodeAction } from "./settings-actions";

function form(kind: string, value?: string) {
  const fd = new FormData();
  fd.set("kind", kind);
  if (value !== undefined) fd.set("value", value);
  return fd;
}

function freeItemForm(boothId?: string, itemId?: string) {
  const fd = new FormData();
  fd.set("kind", "free_item");
  if (boothId !== undefined) fd.set("boothId", boothId);
  if (itemId !== undefined) fd.set("itemId", itemId);
  return fd;
}

describe("saveQkitRewardCodeAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    upsertMock.mockResolvedValue({ error: null });
    listBoothsMock.mockResolvedValue([
      { id: BOOTH, name: "Main", items: [{ id: "item-1", name: "Latte" }] },
    ]);
  });

  it("saves a percent code", async () => {
    expect(await saveQkitRewardCodeAction(form("percent", "15"))).toEqual({
      success: true,
    });
    expect(upsertMock).toHaveBeenCalledWith(
      {
        vendor_id: "vendor-1",
        qkit_code_kind: "percent",
        qkit_code_value: 15,
        qkit_code_booth_id: null,
        qkit_code_item_id: null,
      },
      { onConflict: "vendor_id" },
    );
  });

  it("saves a free item at one of the vendor's booths", async () => {
    expect(
      await saveQkitRewardCodeAction(freeItemForm(BOOTH, "item-1")),
    ).toEqual({ success: true });
    expect(listBoothsMock).toHaveBeenCalledWith(expect.anything(), "vendor-1");
    expect(upsertMock).toHaveBeenCalledWith(
      {
        vendor_id: "vendor-1",
        qkit_code_kind: "free_item",
        qkit_code_value: null,
        qkit_code_booth_id: BOOTH,
        qkit_code_item_id: "item-1",
      },
      { onConflict: "vendor_id" },
    );
  });

  it("rejects a free item with no booth or item", async () => {
    expect((await saveQkitRewardCodeAction(freeItemForm())).success).toBe(
      false,
    );
    expect((await saveQkitRewardCodeAction(freeItemForm(BOOTH))).success).toBe(
      false,
    );
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("rejects a booth id that is not a uuid", async () => {
    const res = await saveQkitRewardCodeAction(
      freeItemForm("not-a-uuid", "item-1"),
    );
    expect(res.success).toBe(false);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("rejects a booth the vendor does not own", async () => {
    const res = await saveQkitRewardCodeAction(
      freeItemForm("9d1c7a40-2f33-4c55-9e0d-3a7b1f6e8c22", "item-1"),
    );
    expect(res.success).toBe(false);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("rejects an item that is not priced in that booth", async () => {
    const res = await saveQkitRewardCodeAction(freeItemForm(BOOTH, "item-9"));
    expect(res.success).toBe(false);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("accepts a two-decimal dollar value", async () => {
    const res = await saveQkitRewardCodeAction(form("fixed", "2.50"));
    expect(res.success).toBe(true);
  });

  it("rejects more than two decimals", async () => {
    const res = await saveQkitRewardCodeAction(form("fixed", "2.505"));
    expect(res.success).toBe(false);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("rejects a percent out of range", async () => {
    const res = await saveQkitRewardCodeAction(form("percent", "101"));
    expect(res.success).toBe(false);
  });

  it("clears both columns for none", async () => {
    await saveQkitRewardCodeAction(form("none"));
    expect(upsertMock).toHaveBeenCalledWith(
      {
        vendor_id: "vendor-1",
        qkit_code_kind: null,
        qkit_code_value: null,
        qkit_code_booth_id: null,
        qkit_code_item_id: null,
      },
      { onConflict: "vendor_id" },
    );
  });
});
