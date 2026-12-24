// @vitest-environment jsdom
// src/features/card-check/components/check-form.dom.test.tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";

const { checkStatusActionMock, forgetProofMock, openMock } = vi.hoisted(() => ({
  openMock: vi.fn(),
  forgetProofMock: vi.fn(),
  checkStatusActionMock: vi.fn(),
}));

vi.mock("../api/check-status-action", () => ({
  checkStatusAction: checkStatusActionMock,
}));
vi.mock("../api/open-saved-card-action", () => ({
  openSavedCardAction: openMock,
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

describe("CheckForm with a saved card", () => {
  const found = { status: "found", cards: [], phone: "+6591234567" };
  beforeEach(() => {
    vi.clearAllMocks();
    forgetProofMock.mockResolvedValue({ success: true });
    openMock.mockResolvedValue(found);
  });

  it("opens once under StrictMode, shows a busy status, then masks the phone", async () => {
    let resolve!: (v: typeof found) => void;
    openMock.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    render(
      <StrictMode>
        <CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />
      </StrictMode>,
    );
    const busy = screen.getByRole("status");
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(busy).toHaveTextContent("Opening your saved card");
    expect(
      screen.queryByLabelText("Your phone number"),
    ).not.toBeInTheDocument();
    resolve(found);
    expect(await screen.findByText("9123 ****")).toBeInTheDocument();
    expect(screen.queryByText("+6591234567")).not.toBeInTheDocument();
    expect(openMock).toHaveBeenCalledExactlyOnceWith("v1");
    expect(checkStatusActionMock).not.toHaveBeenCalled();
  });

  it("does not open when there is no saved card at mount", () => {
    const { rerender } = render(<CheckForm shopName="Kaya" vendorId="v1" />);
    rerender(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    expect(screen.getByLabelText("Your phone number")).toBeInTheDocument();
    expect(openMock).not.toHaveBeenCalled();
  });

  it.each([
    ["an idle result", () => openMock.mockResolvedValue({ status: "idle" })],
    ["a rejected call", () => openMock.mockRejectedValue(new Error("down"))],
  ])("falls back to the plain form on %s", async (_label, arrange) => {
    arrange();
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    expect(
      await screen.findByLabelText("Your phone number"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the rate limit message with the form", async () => {
    openMock.mockResolvedValue({
      status: "error",
      message: "Too many tries. Please wait a minute and try again.",
    });
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many tries",
    );
    expect(screen.getByLabelText("Your phone number")).toBeInTheDocument();
  });

  it("lets a touch user forget the card from the opened view", async () => {
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    await user.pointer({
      keys: "[TouchA]",
      target: await screen.findByRole("button", {
        name: "Forget saved card on this browser",
      }),
    });
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Forget card" }),
    });
    expect(forgetProofMock).toHaveBeenCalledWith("v1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Saved card forgotten",
    );
    const phone = screen.getByLabelText("Your phone number");
    await waitFor(() => expect(phone).toHaveFocus());
    expect(phone).toHaveAccessibleDescription(/Saved card forgotten/);
    expect(screen.queryByText("9123 ****")).not.toBeInTheDocument();
  });

  it("does not open over a referral link, so the code is still submitted", async () => {
    checkStatusActionMock.mockResolvedValue({ status: "none", message: "No" });
    const user = userEvent.setup();
    render(
      <CheckForm
        shopName="Kaya"
        vendorId="v1"
        referralCode="HOST1"
        hasSavedCard
      />,
    );
    await user.type(screen.getByLabelText("Your phone number"), "91234567");
    await user.click(screen.getByRole("button", { name: "Check my card" }));
    expect(openMock).not.toHaveBeenCalled();
    const sent = checkStatusActionMock.mock.calls[0]![1] as FormData;
    expect(sent.get("ref")).toBe("HOST1");
  });

  it("lets a touch user type a number while the card is still opening", async () => {
    let resolve!: (v: typeof found) => void;
    openMock.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    const skip = screen.getByRole("button", { name: "Enter number instead" });
    expect(skip).toHaveClass("min-h-11");
    await user.pointer({ keys: "[TouchA]", target: skip });
    const phone = screen.getByLabelText("Your phone number");
    expect(phone).toHaveFocus();
    await user.type(phone, "9888");

    await act(async () => resolve(found));

    expect(screen.getByLabelText("Your phone number")).toHaveValue("9888");
    expect(screen.queryByText("9123 ****")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("drops the Enter number button once the card has opened", async () => {
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    expect(await screen.findByText("9123 ****")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Enter number instead" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the opened card and says why when forgetting fails", async () => {
    forgetProofMock.mockResolvedValue({ success: false, error: "Try again." });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    await user.click(
      await screen.findByRole("button", {
        name: "Forget saved card on this browser",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Forget card" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Try again.");
    expect(screen.getByText("9123 ****")).toBeInTheDocument();
  });

  it("reopens the form from Change number and replaces the card on submit", async () => {
    checkStatusActionMock.mockResolvedValue({
      status: "none",
      message: "No rewards",
    });
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    await user.pointer({
      keys: "[TouchA]",
      target: await screen.findByRole("button", {
        name: "Not you? Change number",
      }),
    });
    await user.type(screen.getByLabelText("Your phone number"), "98888888");
    await user.click(screen.getByRole("button", { name: "Check my card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No rewards");
    expect(screen.queryByText("9123 ****")).not.toBeInTheDocument();
  });

  const withHistory = {
    status: "found" as const,
    cards: [],
    phone: "+6591234567",
    history: [
      {
        id: "e1",
        label: "Stamp added",
        programName: null,
        createdAt: "2026-03-01T16:30:00+00:00",
      },
    ],
  };

  it("shows recent visits after the typed form finds a card", async () => {
    checkStatusActionMock.mockResolvedValue(withHistory);
    const user = userEvent.setup();
    render(<CheckForm shopName="Kaya" vendorId="v1" />);
    await user.type(screen.getByLabelText("Your phone number"), "91234567");
    await user.click(screen.getByRole("button", { name: "Check my card" }));
    expect(
      await screen.findByRole("heading", { name: "Recent visits" }),
    ).toBeInTheDocument();
  });

  it("shows recent visits when the saved card opens on its own", async () => {
    openMock.mockResolvedValue(withHistory);
    render(<CheckForm shopName="Kaya" vendorId="v1" hasSavedCard />);
    expect(
      await screen.findByRole("heading", { name: "Recent visits" }),
    ).toBeInTheDocument();
    expect(checkStatusActionMock).not.toHaveBeenCalled();
  });
});
