// @vitest-environment jsdom
// src/features/card-check/components/check-form.dom.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { checkStatusActionMock, forgetProofMock } = vi.hoisted(() => ({
  forgetProofMock: vi.fn(),
  checkStatusActionMock: vi.fn(),
}));

vi.mock("../api/check-status-action", () => ({
  checkStatusAction: checkStatusActionMock,
}));
vi.mock("../api/card-actions", () => ({}));
vi.mock("../api/consent-actions", () => ({}));

vi.mock("@/lib/customer-proof-actions", () => ({
  forgetCustomerProof: forgetProofMock,
}));

import { CheckForm } from "./check-form";
import { STATUS_IDLE } from "../types";

describe("CheckForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    forgetProofMock.mockResolvedValue({ success: true });
  });
  it("explicitly forgets this shop proof before submitting a different customer", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "none",
      message: "No rewards",
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.click(
      screen.getByRole("button", { name: "Forget saved card on this browser" }),
    );
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    expect(forgetProofMock).toHaveBeenCalledWith("v1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Saved card forgotten",
    );
    expect(checkStatusActionMock).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Your phone number"), "98888888");
    await user.click(screen.getByRole("button", { name: "Check my card" }));
    expect(checkStatusActionMock).toHaveBeenCalled();
    expect(forgetProofMock.mock.invocationCallOrder[0]).toBeLessThan(
      checkStatusActionMock.mock.invocationCallOrder[0],
    );
  });
  it("allows retry after forgetting saved proof rejects", async () => {
    forgetProofMock.mockRejectedValueOnce(new Error("unavailable"));
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    const button = screen.getByRole("button", {
      name: "Forget saved card on this browser",
    });
    await user.click(button);
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Could not forget",
    );
    expect(button).not.toBeDisabled();
    await user.click(button);
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Saved card forgotten",
    );
  });

  it("does not open the confirmation while a forget is in flight", async () => {
    let resolve!: (v: { success: true }) => void;
    forgetProofMock.mockReturnValueOnce(
      new Promise((r) => {
        resolve = r;
      }),
    );
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.click(
      screen.getByRole("button", { name: "Forget saved card on this browser" }),
    );
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    const trigger = await screen.findByRole("button", {
      name: "Forgetting saved card…",
    });
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    await user.click(trigger);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    resolve({ success: true });
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  it("keeps the saved card when the forget confirmation is cancelled", async () => {
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.click(
      screen.getByRole("button", { name: "Forget saved card on this browser" }),
    );
    expect(
      screen.getByRole("alertdialog", { name: "Forget this card?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep card" }));
    expect(forgetProofMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("clears the saved card only after the forget confirmation is accepted", async () => {
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.click(
      screen.getByRole("button", { name: "Forget saved card on this browser" }),
    );
    expect(forgetProofMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    expect(forgetProofMock).toHaveBeenCalledWith("v1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Saved card forgotten",
    );
  });

  it("renders the phone input and submit button with the vendor id in a hidden field", () => {
    const { container } = render(<CheckForm shopName="Kaya" vendorId="v1" />);
    expect(screen.getByLabelText("Your phone number")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Check my card" }),
    ).toBeInTheDocument();
    const hidden = container.querySelector('input[name="vendor"]');
    expect(hidden).toHaveValue("v1");
  });

  it("renders no hidden ref field when no referral code is given", () => {
    const { container } = render(<CheckForm shopName="Kaya" vendorId="v1" />);
    expect(container.querySelector('input[name="ref"]')).toBeNull();
  });

  it("renders the referral code in a hidden ref field when given", () => {
    const { container } = render(
      <CheckForm shopName="Kaya" vendorId="v1" referralCode="abc123" />,
    );
    const hidden = container.querySelector('input[name="ref"]');
    expect(hidden).toHaveValue("abc123");
  });

  it("submits the phone and vendor id, then renders a ProgramCardStatus per returned card", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "found",
      phone: "+6591234567",
      cards: [
        {
          programId: "p1",
          name: "Kaya Toast Co.",
          label: "3/10 stamps",
          view: { kind: "dots", filled: 3, total: 10, variant: "dots" },
          rewardReady: false,
          reward_text: "Free kopi",
          qr: "",
          expired: false,
          active: true,
          replacedByName: null,
          carriedOverCount: null,
          activeVouchers: [],
        },
      ],
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.type(screen.getByLabelText("Your phone number"), "91234567");
    await user.click(screen.getByRole("button", { name: "Check my card" }));

    expect(await screen.findByText("Kaya Toast Co.")).toBeInTheDocument();
    expect(checkStatusActionMock).toHaveBeenCalledWith(
      STATUS_IDLE,
      expect.any(FormData),
    );
  });

  it("shows a role=alert message when the action returns an error", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "error",
      message: "Enter a valid Singapore phone number.",
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.type(screen.getByLabelText("Your phone number"), "123");
    await user.click(screen.getByRole("button", { name: "Check my card" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter a valid Singapore phone number.",
    );
  });

  it("shows a role=alert message when the action finds nothing", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "none",
      message: "We could not find any rewards here.",
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.type(screen.getByLabelText("Your phone number"), "91234567");
    await user.click(screen.getByRole("button", { name: "Check my card" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not find any rewards here.",
    );
  });

  it("offers an unticked marketing opt-in and shows the toggle once found", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "found",
      cards: [],
      phone: "+6591234567",
      marketing: { granted: true, shopName: "Kaya", saveFailed: false },
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    expect(
      screen.getByRole("checkbox", { name: /^Yes, Kaya may send me offers/ }),
    ).not.toBeChecked();
    await user.type(screen.getByLabelText("Your phone number"), "91234567");
    await user.click(screen.getByRole("button", { name: "Check my card" }));
    expect(
      await screen.findByRole("button", { name: "Stop marketing messages" }),
    ).toBeInTheDocument();
  });
});
