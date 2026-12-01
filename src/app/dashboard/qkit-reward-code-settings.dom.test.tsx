// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { saveMock } = vi.hoisted(() => ({
  saveMock: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("./settings-actions", () => ({ saveQkitRewardCodeAction: saveMock }));

import { QkitRewardCodeSettings } from "./qkit-reward-code-settings";

describe("QkitRewardCodeSettings", () => {
  it("shows the saved value", () => {
    render(<QkitRewardCodeSettings current={{ kind: "percent", value: 15 }} />);
    expect(screen.getByLabelText("Value")).toHaveValue(15);
  });

  it("starts empty when nothing is saved", () => {
    render(<QkitRewardCodeSettings current={null} />);
    expect(screen.getByLabelText("Value")).toHaveValue(null);
  });

  it("submits the entered value", async () => {
    const user = userEvent.setup();
    render(<QkitRewardCodeSettings current={{ kind: "fixed", value: 2 }} />);
    await user.clear(screen.getByLabelText("Value"));
    await user.type(screen.getByLabelText("Value"), "3.5");
    await user.click(screen.getByRole("button", { name: "Save" }));
    const fd = saveMock.mock.calls[0][0] as FormData;
    expect(fd.get("value")).toBe("3.5");
  });
});
