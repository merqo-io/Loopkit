// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { listDeviceProofs, getShopName, select, matching, rpc } = vi.hoisted(
  () => ({
    listDeviceProofs: vi.fn(),
    getShopName: vi.fn(),
    select: vi.fn(),
    matching: vi.fn(),
    rpc: vi.fn(),
  }),
);
vi.mock("@/lib/customer-proof", () => ({ listDeviceProofs }));
vi.mock("@/lib/shop-name", () => ({ getShopName }));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({
    rpc,
    from: vi.fn(() => ({ select })),
  })),
}));
vi.mock("@/components/customer-shell", () => ({
  CustomerShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import { MyCards } from "./my-cards";

const vendorA = "91111111-1111-4111-8111-111111111111";
const vendorB = "92222222-2222-4222-8222-222222222222";
const tokenA = "a".repeat(32);
const tokenB = "b".repeat(32);
const phone = "+6591234567";

function row(token: string, vendorId: string, name: string) {
  return {
    card_token: token,
    phone,
    stamp_count: 2,
    state: {},
    programs: {
      vendor_id: vendorId,
      name,
      type: "stamp",
      config: {},
      stamps_required: 5,
      reward_text: "Free coffee",
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  select.mockReturnValue({ in: matching });
  listDeviceProofs.mockResolvedValue([
    { vendorId: vendorA, token: tokenA },
    { vendorId: vendorB, token: tokenB },
  ]);
  getShopName.mockImplementation(async (id: string) =>
    id === vendorA ? "Kopi Corner" : null,
  );
  matching.mockResolvedValue({
    data: [
      row(tokenA, vendorA, "Coffee card"),
      row(tokenB, vendorB, "Tea card"),
    ],
    error: null,
  });
});

function expectEmptyState() {
  expect(screen.getByText(/needs a shop's loyalty link/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
}

describe("MyCards", () => {
  it("links each saved card to its shop without exposing phone or token", async () => {
    const { container } = render(await MyCards());

    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      `/c?v=${vendorA}`,
      `/c?v=${vendorB}`,
    ]);
    expect(links[0]).toHaveTextContent("Kopi Corner");
    expect(links[0]).toHaveTextContent("2/5 stamps");
    expect(links[1]).toHaveTextContent("Tea card");
    expect(matching).toHaveBeenCalledWith("card_token", [tokenA, tokenB]);
    expect(rpc).not.toHaveBeenCalled();
    for (const secret of [phone, "91234567", tokenA, tokenB])
      expect(container.innerHTML).not.toContain(secret);
  });

  it("leaves out a card that is gone or belongs to another shop", async () => {
    matching.mockResolvedValue({
      data: [row(tokenB, vendorA, "Tea card")],
      error: null,
    });
    render(await MyCards());

    expectEmptyState();
    expect(getShopName).not.toHaveBeenCalled();
  });

  it.each([
    ["an error result", () => Promise.resolve({ data: null, error: {} })],
    ["a thrown error", () => Promise.reject(new Error("down"))],
  ])("falls back to the link prompt on %s", async (_name, result) => {
    matching.mockImplementation(result);
    render(await MyCards());

    expectEmptyState();
  });

  it("shows the empty state without a lookup when nothing is saved", async () => {
    listDeviceProofs.mockResolvedValue([]);
    render(await MyCards());

    expectEmptyState();
    expect(select).not.toHaveBeenCalled();
  });
});
