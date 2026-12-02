import { describe, it, expect, vi, beforeEach } from "vitest";

const { requireVendorMock, upsertMock } = vi.hoisted(() => ({
  requireVendorMock: vi.fn(),
  upsertMock: vi.fn(),
}));

vi.mock("@/features/auth", () => ({ requireVendor: requireVendorMock }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(async () => ({
    from: vi.fn(() => ({ upsert: upsertMock })),
  })),
}));

import { saveQkitEarnConfigAction } from "@/app/dashboard/settings-actions";

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

describe("saveQkitEarnConfigAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireVendorMock.mockResolvedValue({ user: { id: "v1" } });
    upsertMock.mockResolvedValue({ error: null });
  });

  it("saves the setting for any vendor without a plan check", async () => {
    const res = await saveQkitEarnConfigAction(
      form({ enabled: "on", program_id: "p1" }),
    );

    expect(res.success).toBe(true);
    expect(upsertMock).toHaveBeenCalledWith(
      { vendor_id: "v1", program_id: "p1", enabled: true },
      { onConflict: "vendor_id" },
    );
  });

  it("asks for a program before saving", async () => {
    const res = await saveQkitEarnConfigAction(form({ enabled: "on" }));

    expect(res).toEqual({ success: false, error: "Pick a program first." });
    expect(upsertMock).not.toHaveBeenCalled();
  });
});
