// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

const { connectTelegram, disconnectTelegram, sendTestAlert, refresh } =
  vi.hoisted(() => ({
    connectTelegram: vi.fn(),
    disconnectTelegram: vi.fn(),
    sendTestAlert: vi.fn(),
    refresh: vi.fn(),
  }));
vi.mock("./telegram-actions", () => ({
  connectTelegram,
  disconnectTelegram,
  sendTestAlert,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { TelegramCard } from "./telegram-card";

beforeEach(() => vi.clearAllMocks());

describe("TelegramCard", () => {
  it("connects with a QR and an Open Telegram link, then checks", async () => {
    connectTelegram.mockResolvedValue({
      success: true,
      deepLink: "https://t.me/bot?start=t",
      qrSvgMarkup: "<svg/>",
    });
    render(<TelegramCard linkStatus="unlinked" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Connect Telegram" }),
    );

    expect(
      await screen.findByRole("link", { name: "Open Telegram" }),
    ).toHaveAttribute("href", "https://t.me/bot?start=t");
    expect(screen.getByAltText("Telegram connect QR code")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Check connection" }),
    );
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("shows the server's reason when a link is refused", async () => {
    connectTelegram.mockResolvedValue({ success: false, error: "Too many." });
    render(<TelegramCard linkStatus="unlinked" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Connect Telegram" }),
    );

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Too many."));
  });

  it("asks before disconnecting", async () => {
    disconnectTelegram.mockResolvedValue({ success: true });
    render(<TelegramCard linkStatus="linked" />);

    await userEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    expect(disconnectTelegram).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Stamp card reward alerts stop/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Disconnect" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(disconnectTelegram).toHaveBeenCalledOnce();
  });

  it("offers a re-check, not Connect, when the status is unknown", async () => {
    render(<TelegramCard linkStatus="unknown" />);

    expect(
      screen.getByText("Could not check whether Telegram is connected."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Connect Telegram" }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe("send test", () => {
  const press = async (name: string) => {
    const user = userEvent.setup();
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name }),
    });
  };

  it.each(["unlinked", "unknown"] as const)(
    "is not offered while %s",
    (status) => {
      render(<TelegramCard linkStatus={status} />);
      expect(
        screen.queryByRole("button", { name: "Send test" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    },
  );

  it("disables itself while sending, then says it was sent", async () => {
    let finish: (value: unknown) => void = () => {};
    sendTestAlert.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<TelegramCard linkStatus="linked" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    await press("Send test");
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    finish({ success: true, result: "sent" });

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Test message sent. Check Telegram.",
      ),
    );
    expect(screen.getByRole("button", { name: "Send test" })).toBeEnabled();
  });

  it.each([
    [
      { success: true, result: "not_linked" },
      "Telegram is not connected, so no test message was sent.",
    ],
    [
      { success: true, result: "failed" },
      "Could not confirm the test message was sent. Check Telegram before trying again.",
    ],
    [{ success: false, error: "Too many." }, "Too many."],
    [
      null,
      "Could not confirm the test message was sent. Check Telegram before trying again.",
    ],
  ])("reports %o", async (outcome, text) => {
    if (outcome) sendTestAlert.mockResolvedValue(outcome);
    else sendTestAlert.mockRejectedValue(new Error("offline"));
    render(<TelegramCard linkStatus="linked" />);

    await press("Send test");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(text),
    );
  });

  it("re-reads the connection on not_linked and keeps the reason", async () => {
    sendTestAlert.mockResolvedValue({ success: true, result: "not_linked" });
    const { rerender } = render(<TelegramCard linkStatus="linked" />);

    await press("Send test");
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    rerender(<TelegramCard linkStatus="unlinked" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Telegram is not connected, so no test message was sent.",
    );
  });

  it("drops an old reason when the vendor starts connecting", async () => {
    sendTestAlert.mockResolvedValue({ success: true, result: "not_linked" });
    connectTelegram.mockResolvedValue({ success: false, error: "Too many." });
    const { rerender } = render(<TelegramCard linkStatus="linked" />);
    await press("Send test");
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    rerender(<TelegramCard linkStatus="unlinked" />);

    await press("Connect Telegram");

    await waitFor(() =>
      expect(screen.queryByRole("status")).not.toBeInTheDocument(),
    );
  });

  it("clears the result on disconnect", async () => {
    sendTestAlert.mockResolvedValue({ success: true, result: "sent" });
    disconnectTelegram.mockResolvedValue({ success: true });
    render(<TelegramCard linkStatus="linked" />);
    await press("Send test");
    await waitFor(() =>
      expect(screen.getByRole("status")).not.toBeEmptyDOMElement(),
    );

    await press("Disconnect");
    await press("Disconnect");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByRole("status")).toBeEmptyDOMElement(),
    );
  });
});
