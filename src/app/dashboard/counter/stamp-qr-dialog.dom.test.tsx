// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";

const { mint } = vi.hoisted(() => ({ mint: vi.fn() }));

vi.mock("@/app/dashboard/counter/stamp-qr-actions", () => ({
  mintStampQrAction: mint,
  saveScanCooldownAction: vi.fn(),
}));

import { StampQrDialog } from "./stamp-qr-dialog";

function renderDialog(open = true) {
  return render(
    <StampQrDialog
      programId="p1"
      cooldownMinutes={60}
      open={open}
      onOpenChange={() => {}}
    />,
  );
}

describe("StampQrDialog", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mint.mockReset();
    mint.mockResolvedValue({
      success: true,
      svg: '<svg data-testid="qr"></svg>',
      expiresAt: Date.now() + 90_000,
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the code and mints a fresh one every minute", async () => {
    renderDialog();
    await act(async () => {});
    expect(screen.getByTestId("qr")).toBeInTheDocument();
    expect(mint).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(mint).toHaveBeenCalledTimes(2);
  });

  it("shows the error when the code cannot be made", async () => {
    mint.mockResolvedValue({ success: false, error: "Nope." });
    renderDialog();
    await act(async () => {});
    expect(screen.getByRole("alert")).toHaveTextContent("Nope.");
  });

  it("stops minting once the dialog closes", async () => {
    const { rerender } = renderDialog();
    await act(async () => {});
    expect(mint).toHaveBeenCalledTimes(1);
    rerender(
      <StampQrDialog
        programId="p1"
        cooldownMinutes={60}
        open={false}
        onOpenChange={() => {}}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(180_000);
    });
    expect(mint).toHaveBeenCalledTimes(1);
  });

  it("does not mint while closed", async () => {
    renderDialog(false);
    await act(async () => {});
    expect(mint).not.toHaveBeenCalled();
  });
});
