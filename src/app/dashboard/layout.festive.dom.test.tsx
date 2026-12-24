// @vitest-environment jsdom
// Renders the layout with the real nav, which layout.test.tsx replaces.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import DashboardLayout from "./layout";

const nav = vi.hoisted(() => ({ path: "/dashboard" }));

vi.mock("@/features/auth", () => ({
  requireVendor: vi.fn().mockResolvedValue({
    user: { id: "u1", email: "vendor@business.sg", user_metadata: {} },
  }),
}));
vi.mock("@/lib/admin", () => ({ isAdmin: vi.fn().mockResolvedValue(false) }));
vi.mock("@/lib/program", () => ({ isPro: vi.fn().mockResolvedValue(false) }));
vi.mock("@/lib/vendor", () => ({
  getVendorProfile: vi.fn().mockResolvedValue({ name: "Kopi & Co" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn().mockResolvedValue({
    auth: { signOut: vi.fn() },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: { tour_seen_at: "2026-08-01T00:00:00.000Z" },
        }),
      }),
    }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  usePathname: () => nav.path,
}));
vi.mock("@/components/dashboard-tour", () => ({
  DashboardTour: () => null,
}));
vi.mock("@/components/landing/footer", () => ({ Footer: () => null }));
vi.mock("@/app/actions/feedback", () => ({ submitFeedbackAction: vi.fn() }));
vi.mock("@/app/actions/support", () => ({
  submitSupportMessageAction: vi.fn(),
}));

// Decorations follow the calendar, so the clock is pinned.
const ORDINARY_DAY = new Date("2027-04-15T04:00:00Z");
const CHRISTMAS_DAY = new Date("2026-12-10T04:00:00Z");

beforeEach(() => {
  nav.path = "/dashboard";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(CHRISTMAS_DAY);
  // jsdom has no matchMedia, which the festive strip reads to size itself.
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const page = () => DashboardLayout({ children: <div>page content</div> });
const FESTIVE = "[data-festive], .festive-beside";
// The nav's own class names mention festive-beside, so match the whole class.
const ORNAMENT = /[" ]festive-beside[" ]/;

const openMenuByTouch = async () => {
  const user = userEvent.setup();
  render(await page());
  await user.pointer({
    keys: "[TouchA]",
    target: screen.getByRole("button", { name: /account menu/i }),
  });
};
const switchRow = () =>
  screen.queryByRole("menuitem", { name: /Festive decorations/ });

describe("DashboardLayout festive decorations", () => {
  it("puts the strip between the nav and main, and the pattern last in main", async () => {
    const { container } = render(await page());

    const main = container.querySelector("main")!;
    expect(main.previousElementSibling).toHaveAttribute(
      "data-festive",
      "strip",
    );
    expect(main.lastElementChild).toHaveAttribute("data-festive", "backdrop");
    expect(main).toHaveClass("flex", "flex-col", "w-full", "print:block");
  });

  it("hangs the ornament beside the wordmark, outside the link's hover fade", async () => {
    const { container } = render(await page());

    const motif = container.querySelector("header .festive-beside")!;
    expect(motif).not.toBeNull();
    expect(motif.closest("a")).toBeNull();
  });

  it("includes the decorations in the server HTML", async () => {
    const html = renderToString(await page());

    expect(html).toContain('data-festive="strip"');
    expect(html).toContain('data-festive="backdrop"');
    expect(html).toMatch(ORNAMENT);
  });

  it("offers the decorations choice in the account menu by touch", async () => {
    await openMenuByTouch();

    expect(switchRow()).toBeInTheDocument();
  });

  it("renders nothing festive outside a run", async () => {
    vi.setSystemTime(ORDINARY_DAY);
    await openMenuByTouch();

    expect(document.querySelector(FESTIVE)).toBeNull();
    expect(document.querySelector("main")!.childElementCount).toBe(1);
    expect(switchRow()).toBeNull();
  });

  it("keeps the counter screen plain, in the server HTML too", async () => {
    nav.path = "/dashboard/counter";

    const html = renderToString(await page());
    expect(html).not.toContain("data-festive");
    expect(html).not.toMatch(ORNAMENT);

    const { container } = render(await page());
    expect(container.querySelector(FESTIVE)).toBeNull();
    expect(container.querySelector("main")!.childElementCount).toBe(1);
  });
});
