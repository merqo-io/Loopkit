// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DashboardNav } from "./dashboard-nav";
import type { ActionResult } from "@merqo/ui/kit-api";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/activity",
}));

const { submitFeedbackMock } = vi.hoisted(() => ({
  submitFeedbackMock: vi.fn(async (): Promise<ActionResult> => ({
    success: true,
  })),
}));
vi.mock("@/app/actions/feedback", () => ({
  submitFeedbackAction: submitFeedbackMock,
}));

const { submitSupportMock } = vi.hoisted(() => ({
  submitSupportMock: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/app/actions/support", () => ({
  submitSupportMessageAction: submitSupportMock,
}));

// A festival run adds a row to the account menu, so the clock is pinned to an
// ordinary day; layout.festive.dom.test.tsx covers the decorations.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-04-15T04:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("DashboardNav", () => {
  const baseProps = {
    signOut: vi.fn(async () => {}),
    accountName: "Kopi Corner",
    avatarUrl: null,
    tier: "free" as const,
  };

  it("renders Counter, Customers, Activity, and Stats as inline nav links", () => {
    render(<DashboardNav {...baseProps} />);
    expect(screen.getByRole("link", { name: "Counter" })).toHaveAttribute(
      "href",
      "/dashboard/counter",
    );
    expect(screen.getByRole("link", { name: "Customers" })).toHaveAttribute(
      "href",
      "/dashboard/customers",
    );
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "href",
      "/dashboard/activity",
    );
    expect(screen.getByRole("link", { name: "Stats" })).toHaveAttribute(
      "href",
      "/dashboard/stats",
    );
    expect(
      screen.queryByRole("link", { name: "Referrals" }),
    ).not.toBeInTheDocument();
  });

  it("orders the inline nav Counter, Customers, Activity, Stats and links the logo home", () => {
    render(<DashboardNav {...baseProps} />);
    const links = screen.getAllByRole("link");
    const navLabels = ["Counter", "Customers", "Activity", "Stats"];
    const navLinks = links.filter((l) =>
      navLabels.includes(l.textContent ?? ""),
    );
    expect(navLinks.map((l) => l.textContent)).toEqual(navLabels);
    expect(
      screen.getByRole("link", { name: /loopkit dashboard home/i }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("renders a mobile menu toggle", () => {
    render(<DashboardNav {...baseProps} />);
    expect(
      screen.getByRole("button", { name: /mobile navigation menu/i }),
    ).toBeInTheDocument();
  });

  it("carries data-tour anchors for the onboarding tour", () => {
    render(<DashboardNav {...baseProps} />);
    expect(
      screen.getByRole("button", { name: /mobile navigation menu/i }),
    ).toHaveAttribute("data-tour", "nav-menu");
    expect(
      screen.getByRole("button", { name: /account menu/i }),
    ).toHaveAttribute("data-tour", "nav-account");
    expect(screen.getByRole("link", { name: "Counter" })).toHaveAttribute(
      "data-tour",
      "nav-counter",
    );
    expect(screen.getByRole("link", { name: "Customers" })).toHaveAttribute(
      "data-tour",
      "nav-customers",
    );
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "data-tour",
      "nav-activity",
    );
    expect(screen.getByRole("link", { name: "Stats" })).toHaveAttribute(
      "data-tour",
      "nav-stats",
    );
  });

  it("account menu has Switch products, Profile, Plan, Get help, Feedback, Programs, Theme, Text size, then Sign out, in order", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    const menuItems = screen.getAllByRole("menuitem");
    expect(menuItems.map((item) => item.textContent)).toEqual([
      "Switch products",
      "Profile",
      "Plan · Free",
      "Get help",
      "Feedback",
      "Programs",
      "Theme · System",
      "Text size · 100%",
      "Sign out",
    ]);
    expect(screen.getByText("Preferences")).toBeInTheDocument();
  });

  it("shows the tier badge behind the opened account menu", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} tier="pro" />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    expect(screen.getByText("Pro")).toBeInTheDocument();
  });

  it("account menu shows the real stall name, not a static 'Vendor account' label", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    const menu = within(screen.getByRole("menu"));
    expect(menu.getByText("Kopi Corner")).toBeInTheDocument();
    expect(screen.queryByText("Vendor account")).not.toBeInTheDocument();
    expect(screen.queryByText("vendor@example.com")).not.toBeInTheDocument();
  });

  it("shows the stall name beside the avatar in the trigger itself, not just inside the opened menu", () => {
    render(<DashboardNav {...baseProps} />);
    const accountButton = screen.getByRole("button", {
      name: /account menu/i,
    });
    expect(within(accountButton).getByText("Kopi Corner")).toBeInTheDocument();
  });

  it("opening Feedback from the account menu and submitting calls submitFeedbackAction with the picked NPS score", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    await user.click(screen.getByRole("menuitem", { name: /feedback/i }));

    await user.click(screen.getByRole("radio", { name: "9" }));
    await user.type(screen.getByRole("textbox"), "Great app");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(submitFeedbackMock).toHaveBeenCalledWith({
      nps: 9,
      message: "Great app",
    });
  });

  it("a failed feedback submit surfaces an inline error, not a silent failure", async () => {
    submitFeedbackMock.mockResolvedValueOnce({
      success: false,
      error: "boom",
    });
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    await user.click(screen.getByRole("menuitem", { name: /feedback/i }));
    await user.click(screen.getByRole("radio", { name: "9" }));
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(await screen.findByText("boom")).toBeInTheDocument();
  });

  it("account menu offers a Switch products submenu listing the other three live kits", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    await user.click(await screen.findByText(/switch products/i));

    const qkit = await screen.findByRole("menuitem", { name: "QKit" });
    expect(qkit).toHaveAttribute("href", "https://qkit.merqo.io");
    const paykit = await screen.findByRole("menuitem", { name: "PayKit" });
    expect(paykit).toHaveAttribute("href", "https://paykit.merqo.io");
    const stockkit = await screen.findByRole("menuitem", {
      name: "StockKit",
    });
    expect(stockkit).toHaveAttribute("href", "https://stockkit.merqo.io");
    expect(
      screen.queryByRole("menuitem", { name: "LoopKit" }),
    ).not.toBeInTheDocument();
  });

  it("opening Get help and submitting maps the sheet's message to submitSupportMessageAction's body field", async () => {
    const user = userEvent.setup();
    render(<DashboardNav {...baseProps} />);
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    await user.click(screen.getByRole("menuitem", { name: /get help/i }));

    const textbox = screen.getByRole("textbox");
    await user.type(textbox, "Something broke");
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(submitSupportMock).toHaveBeenCalledWith(
      expect.objectContaining({ body: "Something broke" }),
    );
  });

  it("draws a full-strength focus ring on the wordmark link", () => {
    render(<DashboardNav {...baseProps} />);

    const wordmark = screen.getByRole("link", {
      name: /loopkit dashboard home/i,
    });
    expect(wordmark).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-offset-2",
    );
    expect(wordmark).not.toHaveClass(
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring/50",
    );
  });
});
