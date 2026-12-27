// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  unstable_rethrow: vi.fn(),
}));
vi.mock("@/lib/admin", () => ({ requireAdmin: vi.fn(async () => ({})) }));
vi.mock("@/lib/admin-data", () => ({
  listProgramStats: vi.fn(),
  readShopNames: vi.fn(),
  recentActivity: vi.fn(),
}));

import {
  listProgramStats,
  readShopNames,
  recentActivity,
  type ProgramStatsRow,
} from "@/lib/admin-data";
import AdminOverviewPage from "./page";

function quiet(id: string): ProgramStatsRow {
  return {
    id,
    name: `Quiet ${id}`,
    active: true,
    vendor_id: "v1",
    customer_count: 10,
    stamps_issued: 0,
    rewards_redeemed: 0,
    last_activity_at: null,
    created_at: "2020-01-01T00:00:00Z",
  };
}

beforeEach(() => {
  vi.mocked(listProgramStats).mockResolvedValue([
    {
      ...quiet("p1"),
      customer_count: 120,
      stamps_issued: 900,
      rewards_redeemed: 60,
    },
  ]);
  vi.mocked(readShopNames).mockResolvedValue({
    names: new Map([["v1", "Teh Stall"]]),
    failed: false,
  });
  vi.mocked(recentActivity).mockResolvedValue([
    {
      id: "e1",
      kind: "stamp",
      created_at: "2026-07-10T00:00:00Z",
      phone: "+6591234567",
      program_id: "p9",
      program_name: "Coffee Stamps",
      vendor_id: "v1",
      shop_name: "Kopi Corner",
    },
  ]);
});

describe("AdminOverviewPage", () => {
  it("renders attention, numbers, activity and shortcuts with links", async () => {
    render(await AdminOverviewPage());

    expect(screen.getByRole("link", { name: "Quiet p1" })).toHaveAttribute(
      "href",
      "/admin/programs/p1",
    );
    expect(
      screen.getByText(/^Teh Stall\. No stamps or rewards yet/),
    ).toBeInTheDocument();
    expect(readShopNames).toHaveBeenCalledWith(["v1"]);
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("1 switched on now")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Coffee Stamps" })).toHaveAttribute(
      "href",
      "/admin/programs/p9",
    );
    expect(screen.getByRole("link", { name: "Kopi Corner" })).toHaveAttribute(
      "href",
      "/admin/vendors/v1",
    );
    expect(screen.getByText("Programs by health")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "All programs 1" }),
    ).toHaveAttribute("href", "/admin/programs");
  });

  it("summarises the quiet programs that do not fit", async () => {
    vi.mocked(listProgramStats).mockResolvedValue(
      Array.from({ length: 10 }, (_, i) => quiet(`q${i}`)),
    );

    render(await AdminOverviewPage());

    expect(
      screen.getByRole("link", { name: "2 more quiet programs" }),
    ).toHaveAttribute("href", "/admin/programs");
  });

  it("shows empty states when there is nothing yet", async () => {
    vi.mocked(listProgramStats).mockResolvedValue([]);
    vi.mocked(recentActivity).mockResolvedValue([]);

    render(await AdminOverviewPage());

    expect(screen.getByText("Nothing needs attention.")).toBeInTheDocument();
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
  });

  it("says what failed to load and does not show zeros or empty lists", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(listProgramStats).mockRejectedValue(new Error("boom"));
    vi.mocked(recentActivity).mockRejectedValue(new Error("boom"));

    render(await AdminOverviewPage());

    expect(
      screen.getByText("Could not load what needs attention."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Could not load the key numbers."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Could not load recent activity."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nothing needs attention.")).toBeNull();
    expect(screen.queryByText("No activity yet.")).toBeNull();
    expect(screen.queryByText("Programs by health")).toBeNull();
  });
});
