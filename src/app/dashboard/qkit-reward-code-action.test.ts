import { beforeEach, describe, expect, it, vi } from "vitest";

const upsertMock = vi.fn();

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

import { saveQkitRewardCodeAction } from "./settings-actions";

function form(kind: string, value?: string) {
  const fd = new FormData();
  fd.set("kind", kind);
  if (value !== undefined) fd.set("value", value);
  return fd;
}

describe("saveQkitRewardCodeAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    upsertMock.mockResolvedValue({ error: null });
  });

  it("saves a percent code", async () => {
    expect(await saveQkitRewardCodeAction(form("percent", "15"))).toEqual({
      success: true,
    });
    expect(upsertMock).toHaveBeenCalledWith(
      { vendor_id: "vendor-1", qkit_code_kind: "percent", qkit_code_value: 15 },
      { onConflict: "vendor_id" },
    );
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
      { vendor_id: "vendor-1", qkit_code_kind: null, qkit_code_value: null },
      { onConflict: "vendor_id" },
    );
  });
});
