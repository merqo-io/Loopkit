import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { get, getAll, set, remove } = vi.hoisted(() => ({
  get: vi.fn(),
  getAll: vi.fn(),
  set: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get, getAll, set, delete: remove })),
}));
import {
  readCustomerProof,
  saveCustomerProof,
  clearCustomerProof,
  readDeviceProof,
  listDeviceProofs,
} from "./customer-proof";
const vendor = "91111111-1111-4111-8111-111111111111";
const token = "11111111111111111111111111111111";
beforeEach(() => vi.clearAllMocks());
describe("customer possession cookie", () => {
  it("clears only the selected vendor proof and rejects malformed cookie scope", async () => {
    get.mockReturnValue({ value: token });
    expect(await readCustomerProof(vendor)).toBe(token);
    remove.mockImplementation(() => get.mockReturnValue(undefined));
    await clearCustomerProof(vendor);
    expect(remove.mock.calls).toEqual([
      ["loopkit_customer_" + vendor],
      ["loopkit_device_" + vendor],
    ]);
    expect(await readCustomerProof(vendor)).toBeNull();
    await expect(clearCustomerProof("../other-cookie")).rejects.toThrow();
    expect(remove).toHaveBeenCalledTimes(2);
  });
  it("does not accept malformed or missing cookies", async () => {
    get.mockReturnValue(undefined);
    expect(await readCustomerProof(vendor)).toBeNull();
    get.mockReturnValue({ value: "phone-only" });
    expect(await readCustomerProof(vendor)).toBeNull();
  });
  it("reads only the vendor scoped capability", async () => {
    get.mockReturnValue({ value: token });
    expect(await readCustomerProof(vendor)).toBe(token);
    expect(get).toHaveBeenCalledWith("loopkit_customer_" + vendor);
  });
  it("stores an opaque HttpOnly capability with bounded lifetime", async () => {
    await saveCustomerProof(vendor, token);
    expect(set).toHaveBeenCalledWith(
      "loopkit_customer_" + vendor,
      token,
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 31536000,
      }),
    );
  });
  it("rejects invalid scope or token without setting any cookie", async () => {
    await expect(saveCustomerProof("invalid", token)).rejects.toThrow();
    await expect(saveCustomerProof(vendor, "invalid")).rejects.toThrow();
    expect(set).not.toHaveBeenCalled();
  });
});

describe("device marker", () => {
  const otherVendor = "92222222-2222-4222-8222-222222222222";
  const jar = new Map<string, string>();
  beforeEach(() => {
    jar.clear();
    get.mockImplementation((name: string) =>
      jar.has(name) ? { value: jar.get(name) } : undefined,
    );
    set.mockImplementation((name: string, value: string) =>
      jar.set(name, value),
    );
    remove.mockImplementation((name: string) => jar.delete(name));
    vi.stubEnv("STAMP_QR_SECRET", "s".repeat(32));
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sets an HttpOnly marker that opens the saved card", async () => {
    await saveCustomerProof(vendor, token);
    expect(set).toHaveBeenCalledWith(
      "loopkit_device_" + vendor,
      expect.any(String),
      set.mock.calls[0]![2],
    );
    expect(jar.get("loopkit_device_" + vendor)).not.toContain(token);
    expect(await readDeviceProof(vendor)).toBe(token);
  });

  it("refuses a copied token, a tampered marker and a rotated token", async () => {
    jar.set("loopkit_customer_" + vendor, token);
    expect(await readDeviceProof(vendor)).toBeNull();
    await saveCustomerProof(vendor, token);
    const marker = jar.get("loopkit_device_" + vendor)!;
    jar.set("loopkit_device_" + vendor, "A" + marker.slice(1));
    if (marker.startsWith("A"))
      jar.set("loopkit_device_" + vendor, "B" + marker.slice(1));
    expect(await readDeviceProof(vendor)).toBeNull();
    jar.set("loopkit_device_" + vendor, "short");
    expect(await readDeviceProof(vendor)).toBeNull();
    jar.set("loopkit_device_" + vendor, marker);
    jar.set("loopkit_customer_" + vendor, "2".repeat(32));
    expect(await readDeviceProof(vendor)).toBeNull();
  });

  it("does not carry a marker across shops or secrets", async () => {
    await saveCustomerProof(vendor, token);
    jar.set("loopkit_customer_" + otherVendor, token);
    jar.set(
      "loopkit_device_" + otherVendor,
      jar.get("loopkit_device_" + vendor)!,
    );
    expect(await readDeviceProof(otherVendor)).toBeNull();
    vi.stubEnv("STAMP_QR_SECRET", "r".repeat(32));
    expect(await readDeviceProof(vendor)).toBeNull();
  });

  it.each(["", "too-short"])(
    "saves the card without a marker when the secret is %j",
    async (secret) => {
      jar.set("loopkit_device_" + vendor, "stale");
      vi.stubEnv("STAMP_QR_SECRET", secret);
      await saveCustomerProof(vendor, token);
      expect(jar.get("loopkit_customer_" + vendor)).toBe(token);
      expect(jar.has("loopkit_device_" + vendor)).toBe(false);
      expect(await readDeviceProof(vendor)).toBeNull();
    },
  );

  it("clears the marker with the card and ignores a malformed shop id", async () => {
    await saveCustomerProof(vendor, token);
    await clearCustomerProof(vendor);
    expect(jar.size).toBe(0);
    expect(await readDeviceProof("../other-cookie")).toBeNull();
  });

  describe("listDeviceProofs", () => {
    beforeEach(() =>
      getAll.mockImplementation(() =>
        [...jar].map(([name, value]) => ({ name, value })),
      ),
    );

    it("lists only the shops whose marker matches", async () => {
      await saveCustomerProof(vendor, token);
      jar.set("loopkit_customer_" + otherVendor, token);
      expect(await listDeviceProofs()).toEqual([{ vendorId: vendor, token }]);
      jar.set("loopkit_device_" + otherVendor, "wrong");
      expect(await listDeviceProofs()).toEqual([{ vendorId: vendor, token }]);
    });

    it("skips malformed cookie names", async () => {
      jar.set("loopkit_customer_not-a-uuid", token);
      jar.set("loopkit_customer_", token);
      jar.set("unrelated", token);
      expect(await listDeviceProofs()).toEqual([]);
    });

    it("caps the list at 20 valid shops", async () => {
      jar.set("loopkit_customer_" + otherVendor, token);
      for (let i = 10; i < 35; i++)
        await saveCustomerProof(
          `93333333-3333-4333-8333-3333333333${i}`,
          token,
        );
      expect(await listDeviceProofs()).toHaveLength(20);
    });

    it("lists nothing without the secret", async () => {
      await saveCustomerProof(vendor, token);
      vi.stubEnv("STAMP_QR_SECRET", "");
      expect(await listDeviceProofs()).toEqual([]);
    });
  });
});
