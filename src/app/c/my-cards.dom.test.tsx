// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { listDeviceProofs, getShopName, select, byToken, live, rpc } =
  vi.hoisted(() => ({
    listDeviceProofs: vi.fn(),
    getShopName: vi.fn(),
    select: vi.fn(),
    byToken: vi.fn(),
    live: vi.fn(),
    rpc: vi.fn(),
  }));
vi.mock("@/lib/engine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/engine")>();
  return {
    getProgress: (...args: Parameters<typeof actual.getProgress>) => {
      if (args[0].type === "broken") throw new Error("bad config");
      return actual.getProgress(...args);
    },
  };
});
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

const phoneB = "+6598765432";

function proven(token: string, vendorId: string, name: string, holder = phone) {
  return {
    card_token: token,
    phone: holder,
    programs: { vendor_id: vendorId, name },
  };
}

function card(
  vendorId: string,
  name: string,
  { holder = phone, type = "stamp", startedAt = new Date().toISOString() } = {},
) {
  return {
    phone: holder,
    stamp_count: 2,
    state: {},
    cycle_started_at: startedAt,
    programs: {
      vendor_id: vendorId,
      name,
      type,
      config: {},
      stamps_required: 5,
      reward_text: "Free coffee",
      expiry_days: 30,
    },
  };
}

const ok = (data: unknown[]) => Promise.resolve({ data, error: null });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  select.mockImplementation((columns: string) =>
    columns.startsWith("card_token")
      ? { in: byToken }
      : { in: () => ({ in: () => ({ eq: live }) }) },
  );
  listDeviceProofs.mockResolvedValue([
    { vendorId: vendorA, token: tokenA },
    { vendorId: vendorB, token: tokenB },
  ]);
  getShopName.mockImplementation(async (id: string) =>
    id === vendorA ? "Kopi Corner" : null,
  );
  byToken.mockImplementation(() =>
    ok([
      proven(tokenA, vendorA, "Old card"),
      proven(tokenB, vendorB, "Tea card", phoneB),
    ]),
  );
  live.mockImplementation(() =>
    ok([
      card(vendorA, "Coffee card"),
      card(vendorB, "Tea card", { holder: phoneB }),
    ]),
  );
});

function expectEmptyState() {
  expect(screen.getByText(/needs a shop's loyalty link/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
}

async function renderRows() {
  const view = render(await MyCards());
  return { ...view, rows: screen.getAllByRole("link") };
}

describe("MyCards", () => {
  it("links each saved card to its shop without exposing phone or token", async () => {
    const { container, rows } = await renderRows();

    expect(rows.map((row) => row.getAttribute("href"))).toEqual([
      `/c?v=${vendorA}`,
      `/c?v=${vendorB}`,
    ]);
    expect(rows[0]).toHaveTextContent("Kopi Corner");
    expect(rows[1]).toHaveTextContent("Tea card");
    expect(byToken).toHaveBeenCalledWith("card_token", [tokenA, tokenB]);
    expect(live).toHaveBeenCalledWith("programs.active", true);
    expect(rpc).not.toHaveBeenCalled();
    for (const secret of [phone, "91234567", phoneB, tokenA, tokenB])
      expect(container.innerHTML).not.toContain(secret);
  });

  it("labels the live program, not the retired one the token belongs to", async () => {
    const { rows } = await renderRows();

    expect(rows[0]).toHaveTextContent("Coffee card: 2/5 stamps");
    expect(rows[0]).not.toHaveTextContent("Old card");
  });

  it("counts several live cards and keeps a shop with none", async () => {
    live.mockImplementation(() =>
      ok([card(vendorA, "Coffee card"), card(vendorA, "Toast card")]),
    );
    const { rows } = await renderRows();

    expect(rows[0]).toHaveTextContent("2 cards");
    expect(rows[1]).toHaveTextContent("No active card right now");
    expect(rows[1]).toHaveAttribute("href", `/c?v=${vendorB}`);
  });

  it("shows an expired card as expired", async () => {
    live.mockImplementation(() =>
      ok([card(vendorA, "Coffee card", { startedAt: "2000-01-01T00:00:00Z" })]),
    );
    const { rows } = await renderRows();

    expect(rows[0]).toHaveTextContent("Coffee card: Expired");
    expect(rows[0]).not.toHaveTextContent("stamps");
  });

  it("keeps every shop when one card's progress cannot be read", async () => {
    live.mockImplementation(() =>
      ok([
        card(vendorA, "Coffee card", { type: "broken" }),
        card(vendorB, "Tea card", { holder: phoneB }),
      ]),
    );
    const { rows } = await renderRows();

    expect(rows[0]).toHaveTextContent("Open to see your card");
    expect(rows[1]).toHaveTextContent("Tea card: 2/5 stamps");
  });

  it("ignores a proven phone's cards at a shop that did not prove it", async () => {
    live.mockImplementation(() =>
      ok([
        card(vendorA, "Coffee card", { holder: phoneB }),
        card(vendorB, "Tea card"),
      ]),
    );
    const { rows } = await renderRows();

    for (const row of rows)
      expect(row).toHaveTextContent("No active card right now");
  });

  it("leaves out a card that is gone or belongs to another shop", async () => {
    byToken.mockImplementation(() => ok([proven(tokenB, vendorA, "Tea card")]));
    render(await MyCards());

    expectEmptyState();
    expect(live).not.toHaveBeenCalled();
    expect(getShopName).not.toHaveBeenCalled();
  });

  it.each([
    ["first", byToken],
    ["second", live],
  ])(
    "falls back to the link prompt when the %s query fails",
    async (_, query) => {
      for (const fail of [
        () => Promise.resolve({ data: null, error: { message: "no" } }),
        () => Promise.reject(new Error("down")),
      ]) {
        query.mockImplementation(fail);
        const { unmount } = render(await MyCards());

        expectEmptyState();
        unmount();
      }
    },
  );

  it("shows the empty state without a lookup when nothing is saved", async () => {
    listDeviceProofs.mockResolvedValue([]);
    render(await MyCards());

    expectEmptyState();
    expect(select).not.toHaveBeenCalled();
  });
});
