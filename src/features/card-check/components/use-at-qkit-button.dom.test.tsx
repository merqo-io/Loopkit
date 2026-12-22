// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { spendMock, toastSuccess, toastError } = vi.hoisted(() => ({
  spendMock: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("../api/card-actions", () => ({ spendVoucherAtQkitAction: spendMock }));
vi.mock("sonner", () => ({
  toast: { success: toastSuccess, error: toastError },
}));

import { UseAtQkitButton } from "./use-at-qkit-button";

function setup() {
  render(<UseAtQkitButton vendorId="v1" phone="+6591234567" voucherId="r1" />);
}

describe("UseAtQkitButton", () => {
  beforeEach(() => {
    spendMock.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it("shows the code after confirming and copies it", async () => {
    spendMock.mockResolvedValue({ success: true, code: "LK-ABCD1234" });
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    setup();
    await user.click(
      screen.getByRole("button", { name: /use at qkit checkout/i }),
    );
    await user.click(screen.getByRole("button", { name: "Get code" }));
    expect(await screen.findByText("LK-ABCD1234")).toBeInTheDocument();
    const fd = spendMock.mock.calls[0][0] as FormData;
    expect(fd.get("voucher")).toBe("r1");
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Copy code" }),
    });
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("LK-ABCD1234"));
    expect(toastSuccess).toHaveBeenCalledWith("Code copied.");
  });

  it("tells the vendor to select the code when the clipboard is unavailable", async () => {
    spendMock.mockResolvedValue({ success: true, code: "LK-ABCD1234" });
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
    });
    setup();
    await user.click(
      screen.getByRole("button", { name: /use at qkit checkout/i }),
    );
    await user.click(screen.getByRole("button", { name: "Get code" }));
    await screen.findByText("LK-ABCD1234");
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Copy code" }),
    });
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "Could not copy. Select the code instead.",
      ),
    );
  });

  it("keeps the button when the action fails", async () => {
    spendMock.mockResolvedValue({ success: false, error: "Not set up." });
    const user = userEvent.setup();
    setup();
    await user.click(
      screen.getByRole("button", { name: /use at qkit checkout/i }),
    );
    await user.click(screen.getByRole("button", { name: "Get code" }));
    await waitFor(() => expect(spendMock).toHaveBeenCalled());
    expect(screen.queryByText(/^LK-/)).not.toBeInTheDocument();
  });

  it("shows the code again for a voucher that already issued one, with no confirm step", async () => {
    spendMock.mockResolvedValue({ success: true, code: "LK-SAME0001" });
    const user = userEvent.setup();
    render(
      <UseAtQkitButton
        vendorId="v1"
        phone="+6591234567"
        voucherId="r1"
        issued
      />,
    );
    await user.click(screen.getByRole("button", { name: "Show code" }));
    expect(await screen.findByText("LK-SAME0001")).toBeInTheDocument();
  });
});
