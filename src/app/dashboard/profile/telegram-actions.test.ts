import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  requireVendor,
  allowVendorAction,
  mintTelegramDeepLink,
  unlinkTelegram,
  sendTestMessage,
} = vi.hoisted(() => ({
  requireVendor: vi.fn(),
  allowVendorAction: vi.fn(),
  mintTelegramDeepLink: vi.fn(),
  unlinkTelegram: vi.fn(),
  sendTestMessage: vi.fn(),
}));
vi.mock("@/features/auth", () => ({ requireVendor }));
vi.mock("@/lib/rate-limit", () => ({
  allowVendorAction,
  RATE_LIMIT_MESSAGE: "Too many tries.",
}));
vi.mock("@/lib/merqo-vendor-telegram", () => ({
  mintTelegramDeepLink,
  unlinkTelegram,
  sendTestMessage,
}));
vi.mock("@merqo/ui", () => ({ qrSvg: async () => "<svg/>" }));

import {
  connectTelegram,
  disconnectTelegram,
  sendTestAlert,
} from "./telegram-actions";

beforeEach(() => {
  vi.clearAllMocks();
  requireVendor.mockResolvedValue({ user: { id: "v1" } });
  allowVendorAction.mockResolvedValue(true);
  mintTelegramDeepLink.mockResolvedValue("https://t.me/bot?start=t");
  unlinkTelegram.mockResolvedValue(true);
  sendTestMessage.mockResolvedValue("sent");
});

describe("signed out", () => {
  it("neither mints nor unlinks", async () => {
    requireVendor.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(connectTelegram()).rejects.toThrow("NEXT_REDIRECT");
    await expect(disconnectTelegram()).rejects.toThrow("NEXT_REDIRECT");
    expect(mintTelegramDeepLink).not.toHaveBeenCalled();
    expect(unlinkTelegram).not.toHaveBeenCalled();
  });
});

describe("connectTelegram", () => {
  it("returns the session vendor's link and its QR", async () => {
    expect(await connectTelegram()).toEqual({
      success: true,
      deepLink: "https://t.me/bot?start=t",
      qrSvgMarkup: "<svg/>",
    });
    expect(mintTelegramDeepLink).toHaveBeenCalledExactlyOnceWith("v1");
    expect(allowVendorAction).toHaveBeenCalledWith(
      "telegram-link",
      "v1",
      5,
      60,
    );
  });

  it("is rate limited before merqo is asked", async () => {
    allowVendorAction.mockResolvedValue(false);
    expect(await connectTelegram()).toEqual({
      success: false,
      error: "Too many tries.",
    });
    expect(mintTelegramDeepLink).not.toHaveBeenCalled();
  });

  it("fails when no token can be made", async () => {
    mintTelegramDeepLink.mockResolvedValue(null);
    expect((await connectTelegram()).success).toBe(false);
  });
});

describe("disconnectTelegram", () => {
  it("unlinks the session vendor", async () => {
    expect((await disconnectTelegram()).success).toBe(true);
    expect(unlinkTelegram).toHaveBeenCalledExactlyOnceWith("v1");
  });

  it("reports a failed unlink", async () => {
    unlinkTelegram.mockResolvedValue(false);
    expect((await disconnectTelegram()).success).toBe(false);
  });
});

describe("sendTestAlert", () => {
  it("sends nothing when signed out", async () => {
    requireVendor.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(sendTestAlert()).rejects.toThrow("NEXT_REDIRECT");
    expect(sendTestMessage).not.toHaveBeenCalled();
  });

  it("is limited to five an hour per vendor, before merqo is asked", async () => {
    allowVendorAction.mockResolvedValue(false);
    expect(await sendTestAlert()).toEqual({
      success: false,
      error: "Too many test messages. Try again in an hour.",
    });
    expect(allowVendorAction).toHaveBeenCalledWith(
      "telegram-test",
      "v1",
      5,
      3600,
    );
    expect(sendTestMessage).not.toHaveBeenCalled();
  });

  it.each(["sent", "not_linked", "failed"])(
    "reports %s for the session vendor",
    async (result) => {
      sendTestMessage.mockResolvedValue(result);
      expect(await sendTestAlert()).toEqual({ success: true, result });
      expect(sendTestMessage).toHaveBeenCalledExactlyOnceWith("v1");
    },
  );
});
