// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  stampTourSeen: vi.fn(),
}));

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
      select: vi.fn().mockReturnValue({ maybeSingle: mocks.maybeSingle }),
    }),
  }),
}));
vi.mock("@/lib/tour-prefs", () => ({
  stampTourSeen: mocks.stampTourSeen,
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/app/dashboard/dashboard-nav", () => ({
  DashboardNav: ({ accountName }: { accountName: string }) => (
    <div data-testid="dashboard-nav" data-account-name={accountName} />
  ),
  DashboardFestiveStrip: () => null,
  DashboardFestiveBackdrop: () => null,
}));
vi.mock("@/components/dashboard-tour", () => ({
  DashboardTour: ({ seen }: { seen: boolean }) => (
    <div data-testid="dashboard-tour" data-seen={String(seen)} />
  ),
}));

vi.mock("@/components/landing/footer", () => ({
  Footer: ({ showSignIn }: { showSignIn?: boolean }) => (
    <div data-testid="footer" data-sign-in={String(showSignIn)} />
  ),
}));

import DashboardLayout from "./layout";
import { getVendorProfile } from "@/lib/vendor";

beforeEach(() => {
  mocks.maybeSingle.mockReset().mockResolvedValue({ data: null });
  mocks.stampTourSeen.mockReset().mockResolvedValue(undefined);
});

describe("DashboardLayout", () => {
  it("wraps DashboardNav in a display:contents div, not its own <header>", async () => {
    // @merqo/ui's DashboardNav owns the actual <header> element (sticky/
    // border/background/blur) internally now — layout.tsx's own wrapper
    // must not introduce a second one, which would break the header's
    // `position: sticky` containing block. `display: contents` removes the
    // wrapper's own box from layout while still applying print:hidden.
    render(await DashboardLayout({ children: <div>content</div> }));

    const nav = screen.getByTestId("dashboard-nav");
    const wrapper = nav.parentElement;
    expect(wrapper).toHaveClass("contents", "print:hidden");
    expect(wrapper?.tagName).not.toBe("HEADER");
  });

  it("labels the account menu with the stall name", async () => {
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(screen.getByTestId("dashboard-nav")).toHaveAttribute(
      "data-account-name",
      "Kopi & Co",
    );
  });

  it("falls back to the shared accountLabel chain when the stall name is empty", async () => {
    vi.mocked(getVendorProfile).mockResolvedValueOnce({ name: "  " } as never);
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(screen.getByTestId("dashboard-nav")).toHaveAttribute(
      "data-account-name",
      "vendor",
    );
  });

  it("ends every page with the family footer, without a sign-in link and hidden in print", async () => {
    render(await DashboardLayout({ children: <div>content</div> }));

    const footer = screen.getByTestId("footer");
    expect(footer).toHaveAttribute("data-sign-in", "false");
    expect(footer.parentElement).toHaveClass("contents", "print:hidden");
  });

  it("passes seen=false to DashboardTour when the vendor has never completed it", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { tour_seen_at: null } });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(screen.getByTestId("dashboard-tour")).toHaveAttribute(
      "data-seen",
      "false",
    );
  });

  it("passes seen=true to DashboardTour once tour_seen_at is set", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: { tour_seen_at: "2026-08-01T00:00:00.000Z" },
    });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(screen.getByTestId("dashboard-tour")).toHaveAttribute(
      "data-seen",
      "true",
    );
  });

  it("passes seen=false when the vendor row doesn't exist yet", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(screen.getByTestId("dashboard-tour")).toHaveAttribute(
      "data-seen",
      "false",
    );
  });

  it("durably stamps tour_seen_at server-side when the vendor has never seen the tour", async () => {
    // Regression test for the real bug: a fast page refresh can land before
    // dashboard-tour.tsx's client-fired, keepalive POST completes, so the
    // next server render must stamp tour_seen_at itself rather than relying
    // solely on that client write.
    mocks.maybeSingle.mockResolvedValue({ data: { tour_seen_at: null } });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(mocks.stampTourSeen).toHaveBeenCalledWith(expect.anything(), "u1");
  });

  it("durably stamps tour_seen_at server-side when no vendor row is found yet", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(mocks.stampTourSeen).toHaveBeenCalledWith(expect.anything(), "u1");
  });

  it("does not re-stamp tour_seen_at once it is already set", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: { tour_seen_at: "2026-08-01T00:00:00.000Z" },
    });
    render(await DashboardLayout({ children: <div>content</div> }));

    expect(mocks.stampTourSeen).not.toHaveBeenCalled();
  });
});
