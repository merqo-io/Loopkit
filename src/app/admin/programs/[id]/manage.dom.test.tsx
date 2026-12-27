// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { setProgramActiveMock, removeCardMock, successMock } = vi.hoisted(
  () => ({
    setProgramActiveMock: vi.fn(),
    removeCardMock: vi.fn(),
    successMock: vi.fn(),
  }),
);
vi.mock("@/app/admin/actions", () => ({
  setProgramActive: setProgramActiveMock,
  removeCard: removeCardMock,
}));
vi.mock("sonner", () => ({ toast: { success: successMock } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { Manage } from "./manage";

const PHONE = "+6591234567";
const card = { id: "c1", phone: PHONE, stamp_count: 3, reward_count: 1 };

function renderManage(active = true) {
  return render(
    <Manage
      program={{ id: "p1", name: "Coffee Stamps", active }}
      cards={[card]}
      stampsRequired={8}
    />,
  );
}

async function openRemoval(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    screen.getByRole("button", { name: `Remove card ${PHONE}` }),
  );
  return screen.getByRole("button", { name: "Remove" });
}

describe("Manage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("asks to confirm before turning a program off", async () => {
    const user = userEvent.setup();
    setProgramActiveMock.mockResolvedValue({ success: true });
    renderManage();

    await user.click(
      screen.getByRole("button", { name: "Deactivate program" }),
    );
    expect(
      screen.getByRole("heading", { name: "Deactivate Coffee Stamps?" }),
    ).toBeInTheDocument();
    expect(setProgramActiveMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Deactivate" }));

    expect(setProgramActiveMock).toHaveBeenCalledWith("p1", false);
    expect(successMock).toHaveBeenCalledWith("Coffee Stamps is now inactive.");
  });

  it("turns a program on at once and states what that does", async () => {
    const user = userEvent.setup();
    setProgramActiveMock.mockResolvedValue({ success: true });
    renderManage(false);

    expect(
      screen.getByText("Customers will be able to check their stamps again."),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Reactivate program" }),
    );

    expect(setProgramActiveMock).toHaveBeenCalledWith("p1", true);
    expect(successMock).toHaveBeenCalledWith("Coffee Stamps is now active.");
  });

  it("removes a card only with a reason and the typed phone number", async () => {
    const user = userEvent.setup();
    removeCardMock.mockResolvedValue({ success: true });
    renderManage();
    expect(screen.getByText(/3\/8 stamps · 1 reward/)).toBeInTheDocument();

    const confirm = await openRemoval(user);
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText("Reason"), "wrong number");
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText(/to confirm/), PHONE);
    await user.click(confirm);

    expect(removeCardMock).toHaveBeenCalledWith("c1", "wrong number");
    expect(successMock).toHaveBeenCalledWith(`Removed ${PHONE}'s card.`);
  });

  it("tells staff that phone numbers are removed from the reason", async () => {
    const user = userEvent.setup();
    renderManage();

    await openRemoval(user);

    expect(
      screen.getByText(/Phone numbers are removed from it\./),
    ).toBeInTheDocument();
  });

  it("keeps the confirm button off with the phrase but no reason", async () => {
    const user = userEvent.setup();
    renderManage();

    const confirm = await openRemoval(user);
    await user.type(screen.getByLabelText(/to confirm/), PHONE);

    expect(confirm).toBeDisabled();
  });

  it("shows a remove failure inline and keeps the dialog open", async () => {
    const user = userEvent.setup();
    removeCardMock.mockResolvedValue({
      success: false,
      error: "Could not remove card",
    });
    renderManage();

    const confirm = await openRemoval(user);
    await user.type(screen.getByLabelText("Reason"), "abusive");
    await user.type(screen.getByLabelText(/to confirm/), PHONE);
    await user.click(confirm);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not remove card",
    );
    expect(
      screen.getByRole("heading", { name: "Remove this card?" }),
    ).toBeInTheDocument();
    expect(successMock).not.toHaveBeenCalled();
  });
});
