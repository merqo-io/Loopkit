// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/admin", () => ({ requireAdmin: vi.fn(async () => ({})) }));
vi.mock("@/lib/admin-vendors", () => ({ listVendors: vi.fn() }));

import { listVendors, type AdminVendorListRow } from "@/lib/admin-vendors";
import AdminVendorsPage from "./page";

function vendor(
  name: string,
  quietCount: number,
  lastActivityAt: string | null,
): AdminVendorListRow {
  return {
    id: name,
    name,
    href: `/admin/vendors/${name}`,
    email: `${name.toLowerCase()}@shop.sg`,
    programCount: 3,
    isPro: false,
    quietCount,
    lastActivityAt,
  };
}

describe("AdminVendorsPage columns", () => {
  it("says why a vendor needs a look and when they were last active", async () => {
    vi.mocked(listVendors).mockResolvedValue({
      rows: [
        vendor("Alpha", 0, "2026-03-02T00:00:00Z"),
        vendor("Bravo", 1, null),
        vendor("Carol", 4, "2026-03-02T00:00:00Z"),
      ],
      total: 3,
      stallNamesFailed: false,
    });

    render(await AdminVendorsPage({ searchParams: Promise.resolve({}) }));

    const row = (name: string) =>
      screen.getByRole("row", { name: new RegExp(name) });
    expect(row("Alpha")).toHaveTextContent("Nothing");
    expect(row("Alpha")).toHaveTextContent("2 Mar 2026");
    expect(row("Bravo")).toHaveTextContent("1 quiet program");
    expect(row("Bravo")).toHaveTextContent("Never");
    expect(row("Carol")).toHaveTextContent("4 quiet programs");
  });
});
