import { beforeEach, describe, expect, it, vi } from "vitest";

const { maybeSingle, rpc } = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ host: "loopkit.test" })),
}));
vi.mock("@merqo/ui", () => ({
  qrSvg: vi.fn(async (url: string) => `<svg data-url="${url}"/>`),
}));
vi.mock("@/features/auth", () => ({
  requireVendor: vi.fn(async () => ({ user: { id: "vendor-1" } })),
}));
const { allowVendor } = vi.hoisted(() => ({ allowVendor: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ allowVendorAction: allowVendor }));
function chain() {
  const c: Record<string, unknown> = {};
  c.select = () => c;
  c.eq = () => c;
  c.maybeSingle = maybeSingle;
  return c;
}
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(async () => ({ from: chain, rpc })),
}));

import { mintStampQrAction, saveScanCooldownAction } from "./stamp-qr-actions";
import { verifyStampToken } from "@/lib/stamp-token";

const program = "00560000-0000-4000-8000-000000000010";

beforeEach(() => {
  vi.clearAllMocks();
  allowVendor.mockResolvedValue(true);
  vi.stubEnv("STAMP_QR_SECRET", "s".repeat(40));
  vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://loopkit.test");
});

describe("mintStampQrAction", () => {
  it("returns a QR for a signed earn link that verifies for the program", async () => {
    maybeSingle.mockResolvedValue({ data: { id: program } });
    const result = await mintStampQrAction(program);
    expect(result.success).toBe(true);
    if (!result.success) return;
    const url = /data-url="([^"]+)"/.exec(result.svg)?.[1] ?? "";
    expect(url).toContain("/earn?t=");
    const token = new URL(url).searchParams.get("t") ?? "";
    expect(verifyStampToken(token)).toMatchObject({
      ok: true,
      programId: program,
    });
    expect(result.expiresAt).toBeGreaterThan(Date.now());
  });

  it("refuses a program the vendor does not own or that is inactive", async () => {
    maybeSingle.mockResolvedValue({ data: null });
    expect((await mintStampQrAction(program)).success).toBe(false);
  });

  it("refuses when the vendor has minted too many codes", async () => {
    allowVendor.mockResolvedValue(false);
    expect((await mintStampQrAction(program)).success).toBe(false);
    expect(allowVendor).toHaveBeenCalledWith("stamp-qr", "vendor-1", 120, 600);
    expect(maybeSingle).not.toHaveBeenCalled();
  });

  it("refuses a malformed program id", async () => {
    expect((await mintStampQrAction("nope")).success).toBe(false);
    expect(maybeSingle).not.toHaveBeenCalled();
  });
});

describe("saveScanCooldownAction", () => {
  function form(minutes: string) {
    const fd = new FormData();
    fd.set("program_id", program);
    fd.set("minutes", minutes);
    return fd;
  }

  it("saves a valid cooldown through the owner-checked rpc", async () => {
    rpc.mockResolvedValue({ error: null });
    expect(await saveScanCooldownAction(form("30"))).toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith("set_scan_cooldown", {
      p_program: program,
      p_minutes: 30,
    });
  });

  it("refuses under 5 minutes before the database", async () => {
    expect((await saveScanCooldownAction(form("4"))).success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reports a database failure", async () => {
    rpc.mockResolvedValue({ error: { message: "boom" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await saveScanCooldownAction(form("30"))).success).toBe(false);
  });
});
