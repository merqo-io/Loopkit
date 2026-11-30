// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QkitEarnSettings } from "./qkit-earn-settings";

vi.mock("./settings-actions", () => ({
  saveQkitEarnConfigAction: vi.fn().mockResolvedValue({ success: true }),
}));

describe("QkitEarnSettings", () => {
  it("shows a not-available note instead of the form when not Pro", () => {
    render(
      <QkitEarnSettings
        programs={[{ id: "p1", name: "Coffee Stamps" }]}
        current={null}
        isPro={false}
      />,
    );
    expect(screen.getByText(/not available yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("says a stamp card shows on every qkit order and is not automatic", () => {
    render(
      <QkitEarnSettings
        programs={[{ id: "p1", name: "Coffee Stamps" }]}
        current={{ programId: "p1", enabled: true }}
        isPro
      />,
    );
    expect(screen.getByText(/shows on every qkit order/i)).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.queryByText(/automatically/i)).not.toBeInTheDocument();
  });

  it("asks a Pro vendor for a stamp program when there is none", () => {
    render(<QkitEarnSettings programs={[]} current={null} isPro />);
    expect(screen.getByText(/create a stamp program/i)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("lets a Pro vendor pick a program and enable it", () => {
    render(
      <QkitEarnSettings
        programs={[{ id: "p1", name: "Coffee Stamps" }]}
        current={null}
        isPro
      />,
    );
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("switch", { name: /show stamp card on qkit orders/i }),
    );
    expect(
      screen.getByRole("switch", { name: /show stamp card on qkit orders/i }),
    ).toBeChecked();
  });
});
