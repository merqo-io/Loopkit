import { createServiceClient } from "@/lib/supabase/server";
import { describe, it, expect, vi, beforeEach } from "vitest";

const { rpcMock, fromMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ rpc: rpcMock, from: fromMock })),
}));
vi.mock("@/lib/customer-proof", async () => {
  const { z } = await import("zod");
  return {
    customerTokenSchema: z.string().regex(/^[a-f0-9]{32}$/),
    saveCustomerProof: vi.fn(),
  };
});
vi.mock("./marketing-sync", () => ({
  syncMarketingConsent: vi.fn(async () => ({
    granted: false,
    shopName: null,
    saveFailed: false,
  })),
}));
vi.mock("@merqo/ui", () => ({ qrSvg: vi.fn(async () => "<svg></svg>") }));

import { joinAndBuildState } from "./join-card";

const row = {
  program_id: "00550000-0000-4000-8000-000000000010",
  name: "Coffee",
  type: "stamp",
  config: { stamps_required: 5, reward_text: "Free kopi" },
  state: {},
  stamp_count: 1,
  card_token: "a".repeat(32),
  reward_text: "Free kopi",
  stamps_required: 5,
  expiry_days: null,
  cycle_started_at: null,
  active: true,
  replaced_by_name: null,
  replaced_by_stamp_count: null,
  vendor_avatar_url: null,
  active_vouchers: [],
};
const pointsRow = {
  ...row,
  program_id: "00550000-0000-4000-8000-000000000020",
  name: "Points Club",
  config: { ...row.config, variant: "points" },
  card_token: "b".repeat(32),
};
const cardRows = [
  { id: "c1", card_token: row.card_token },
  { id: "c2", card_token: pointsRow.card_token },
];

function query(result: unknown) {
  const builder = {
    select: vi.fn(() => builder),
    in: vi.fn(() => builder),
    order: vi.fn(() => builder),
    limit: vi.fn(() => builder),
    then: (resolve: (value: unknown) => unknown) => resolve(result),
  };
  return builder;
}

function event(id: number, kind: string, extra: object = {}, card = "c1") {
  return {
    id: `e${id}`,
    card_id: card,
    kind,
    created_at: "2026-03-01T16:30:00+00:00",
    delta: null,
    won: null,
    ...extra,
  };
}

function setup(events: object[], cards: object[] = cardRows.slice(0, 1)) {
  const cardsQuery = query({ data: cards, error: null });
  const eventsQuery = query({ data: events, error: null });
  fromMock.mockImplementation((table: string) =>
    table === "cards" ? cardsQuery : eventsQuery,
  );
  return { cardsQuery, eventsQuery };
}

const open = () =>
  joinAndBuildState({
    vendorId: "00550000-0000-4000-8000-000000000001",
    phone: "+6591234567",
    token: null,
    referralCode: null,
    optIn: false,
    shownShop: "",
  });

describe("recent visits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpcMock.mockResolvedValue({ data: { cards: [row] }, error: null });
  });

  it("words every kind for the customer and skips an unknown one", async () => {
    setup([
      event(1, "stamp"),
      event(2, "visit", { won: false }),
      event(3, "visit", { won: true }),
      event(4, "win"),
      event(5, "redeem"),
      event(6, "adjust", { delta: 2 }),
      event(7, "adjust", { delta: -1 }),
      event(8, "regen"),
      event(9, "points_reward_selected"),
      event(10, "points_offset_applied"),
      event(11, "mystery"),
      event(12, "toString"),
    ]);
    const state = await open();
    expect(state.history?.map((v) => v.label)).toEqual([
      "Stamp added",
      "Visit",
      "Reward won",
      "Reward won",
      "Reward used",
      "Corrected by the shop: +2",
      "Corrected by the shop: stamps removed",
      "New card started",
      "Points reward chosen",
      "Points discount used",
    ]);
    expect(state.history?.[0]).toEqual({
      id: "e1",
      label: "Stamp added",
      programName: null,
      createdAt: "2026-03-01T16:30:00+00:00",
    });
  });

  it("asks only for the returned cards, newest first, capped at 10", async () => {
    const { cardsQuery, eventsQuery } = setup([]);
    await open();
    expect(cardsQuery.in).toHaveBeenCalledWith("card_token", [row.card_token]);
    expect(eventsQuery.in).toHaveBeenCalledWith("card_id", ["c1"]);
    expect(eventsQuery.order.mock.calls).toEqual([
      ["created_at", { ascending: false }],
      ["id", { ascending: false }],
    ]);
    expect(eventsQuery.limit).toHaveBeenCalledWith(10);
    expect(eventsQuery.select).toHaveBeenCalledWith(
      "id,card_id,kind,created_at,delta:payload->delta,won:payload->won",
    );
  });

  it("never returns an adjustment reason", async () => {
    setup([
      event(1, "adjust", {
        delta: 1,
        reason: "private note",
        payload: { delta: 1, reason: "private note" },
      }),
    ]);
    expect(JSON.stringify(await open())).not.toContain("private note");
  });

  it("names programs, and words points stamps, when there are several cards", async () => {
    rpcMock.mockResolvedValue({
      data: { cards: [row, pointsRow] },
      error: null,
    });
    setup(
      [
        event(1, "stamp", {}, "c2"),
        event(2, "stamp"),
        event(3, "adjust", { delta: -5 }, "c2"),
      ],
      cardRows,
    );
    const state = await open();
    expect(state.history).toMatchObject([
      { label: "Points added", programName: "Points Club" },
      { label: "Stamp added", programName: "Coffee" },
      { label: "Corrected by the shop: points removed" },
    ]);
  });

  it.each(["cards", "stamp_events"])(
    "still returns the card when the %s query fails",
    async (failing) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      fromMock.mockImplementation((table: string) =>
        query(
          table === failing
            ? { data: null, error: { message: "boom +6591234567" } }
            : { data: cardRows, error: null },
        ),
      );
      const state = await open();
      expect(state.status).toBe("found");
      expect(state.cards).toHaveLength(1);
      expect(state.history).toEqual([]);
      expect(log.mock.calls).toEqual([
        ["[card-check] could not load recent visits"],
      ]);
      log.mockRestore();
    },
  );

  it("reads no history when the join fails", async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: "denied" } });
    expect((await open()).status).toBe("error");
    expect(fromMock).not.toHaveBeenCalled();
    expect(createServiceClient).toHaveBeenCalledOnce();
  });
});
