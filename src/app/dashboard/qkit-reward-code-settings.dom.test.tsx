// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { saveMock } = vi.hoisted(() => ({
  saveMock: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("./settings-actions", () => ({ saveQkitRewardCodeAction: saveMock }));

import { QkitRewardCodeSettings } from "./qkit-reward-code-settings";

Object.assign(Element.prototype, {
  hasPointerCapture: () => false,
  setPointerCapture: () => {},
  releasePointerCapture: () => {},
  scrollIntoView: () => {},
});

const booths = [
  { id: "b1", name: "Main booth", items: [{ id: "i1", name: "Latte" }] },
];

describe("QkitRewardCodeSettings", () => {
  it("shows the saved value", () => {
    render(
      <QkitRewardCodeSettings
        current={{ kind: "percent", value: 15 }}
        booths={booths}
      />,
    );
    expect(screen.getByLabelText("Value")).toHaveValue(15);
  });

  it("starts empty when nothing is saved", () => {
    render(<QkitRewardCodeSettings current={null} booths={booths} />);
    expect(screen.getByLabelText("Value")).toHaveValue(null);
  });

  it("submits the entered value", async () => {
    const user = userEvent.setup();
    render(
      <QkitRewardCodeSettings
        current={{ kind: "fixed", value: 2 }}
        booths={booths}
      />,
    );
    await user.clear(screen.getByLabelText("Value"));
    await user.type(screen.getByLabelText("Value"), "3.5");
    await user.click(screen.getByRole("button", { name: "Save" }));
    const fd = saveMock.mock.calls[0][0] as FormData;
    expect(fd.get("value")).toBe("3.5");
  });

  it("explains when there is no booth to pick", () => {
    render(
      <QkitRewardCodeSettings
        current={{ kind: "free_item", boothId: "b1", itemId: "i1" }}
        booths={[]}
      />,
    );
    expect(screen.getByText(/no QKit booths/)).toBeTruthy();
  });

  it("switches to free item and picks a booth and item", async () => {
    const user = userEvent.setup();
    render(<QkitRewardCodeSettings current={null} booths={booths} />);
    await user.click(screen.getByLabelText("Code type"));
    await user.click(await screen.findByRole("option", { name: "Free item" }));
    expect(screen.queryByLabelText("Value")).toBeNull();
    await user.click(screen.getByLabelText("Booth"));
    await user.click(await screen.findByRole("option", { name: "Main booth" }));
    await user.click(screen.getByLabelText("Free item"));
    await user.click(await screen.findByRole("option", { name: "Latte" }));
    expect(screen.getByLabelText("Free item")).toHaveTextContent("Latte");
  });

  it("shows booth and item instead of a value for a free item", () => {
    render(
      <QkitRewardCodeSettings
        current={{ kind: "free_item", boothId: "b1", itemId: "i1" }}
        booths={booths}
      />,
    );
    expect(screen.queryByLabelText("Value")).toBeNull();
    expect(screen.getByLabelText("Booth")).toHaveTextContent("Main booth");
    expect(screen.getByLabelText("Free item")).toHaveTextContent("Latte");
  });
});
