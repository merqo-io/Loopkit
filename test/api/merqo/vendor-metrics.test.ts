import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { z } from "zod";

const { listUsersMock, fromMock } = vi.hoisted(() => ({
  listUsersMock: vi.fn(),
  fromMock: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({
    auth: { admin: { listUsers: listUsersMock } },
    from: fromMock,
  })),
}));

import { GET } from "@/app/api/merqo/vendor-metrics/route";

// Local copy of merqo's vendor-metrics contract.
const contract = z.object({
  product: z.literal("loopkit"),
  generated_at: z.iso.datetime(),
  metrics: z
    .array(
      z.object({
        key: z.string(),
        label: z.string(),
        value: z.string(),
        hint: z.string().optional(),
      }),
    )
    .max(8),
});

type Row = Record<string, unknown>;
type Table = "stamp_events" | "cards";

// Reads "a.b.c" and the PostgREST text operator "a->>b" from a joined row.
function read(row: Row, path: string): unknown {
  const [column, jsonKey] = path.split("->>");
  if (jsonKey) {
    const json = row[column] as Row | undefined;
    return json?.[jsonKey] === undefined ? undefined : String(json[jsonKey]);
  }
  return path
    .split(".")
    .reduce<unknown>((value, key) => (value as Row | undefined)?.[key], row);
}

// In-memory count builder that applies the filters it is given, so scoping and
// date bounds are asserted through results, not through call arguments.
function counting(data: Row[], error: { message: string } | null) {
  const filters: ((row: Row) => boolean)[] = [];
  const q = {
    select: (columns: string, options: unknown) => {
      expect(columns).toContain("!inner(");
      expect(options).toEqual({ count: "exact", head: true });
      return q;
    },
    eq: (path: string, value: unknown) => {
      filters.push((row) => read(row, path) === value);
      return q;
    },
    in: (path: string, values: unknown[]) => {
      filters.push((row) => values.includes(read(row, path)));
      return q;
    },
    gte: (path: string, value: string) => {
      filters.push(
        (row) => Date.parse(read(row, path) as string) >= Date.parse(value),
      );
      return q;
    },
    then: (resolve: (v: unknown) => void) =>
      resolve({
        count: error
          ? null
          : data.filter((r) => filters.every((f) => f(r))).length,
        error,
      }),
  };
  return q;
}

function mockTables(tables: Partial<Record<Table, Row[]>>, failing?: Table) {
  fromMock.mockImplementation((table: Table) =>
    counting(
      tables[table] ?? [],
      table === failing ? { message: "boom" } : null,
    ),
  );
}

// The frozen clock puts the window start at Singapore midnight six days back.
const NOW = "2026-12-23T04:00:00.000Z";
const INSIDE = "2026-12-20T02:00:00.000Z";

function event(
  kind: string,
  { at = INSIDE, vendor = "v1", payload = {} as Row } = {},
): Row {
  return {
    kind,
    created_at: at,
    payload,
    cards: { programs: { vendor_id: vendor } },
  };
}

const card = (vendor = "v1"): Row => ({ programs: { vendor_id: vendor } });

const AUTH = "Bearer test-secret";

const req = (email?: string, auth: string | undefined = AUTH) =>
  new Request(
    `http://localhost/api/merqo/vendor-metrics${
      email === undefined ? "" : `?email=${encodeURIComponent(email)}`
    }`,
    { headers: auth ? { Authorization: auth } : {} },
  );

async function values(email = "v@x.com") {
  const res = await GET(req(email));
  expect(res.status).toBe(200);
  const body = contract.parse(await res.json());
  return Object.fromEntries(body.metrics.map((m) => [m.key, m.value]));
}

describe("GET /api/merqo/vendor-metrics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date(NOW) });
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.MERQO_METRICS_SECRET = "test-secret";
    listUsersMock.mockResolvedValue({
      data: { users: [{ id: "v1", email: "v@x.com" }] },
      error: null,
    });
    mockTables({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("401 when the bearer is missing or wrong", async () => {
    expect((await GET(req("v@x.com", ""))).status).toBe(401);
    expect((await GET(req("v@x.com", "Bearer nope"))).status).toBe(401);
    expect(listUsersMock).not.toHaveBeenCalled();
  });

  it("400 when email is missing or invalid, before any read", async () => {
    expect((await GET(req())).status).toBe(400);
    expect((await GET(req("nope"))).status).toBe(400);
    expect(listUsersMock).not.toHaveBeenCalled();
  });

  it("404 for an unknown vendor", async () => {
    const res = await GET(req("other@x.com"));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });

  it("503 when the user directory cannot be read", async () => {
    listUsersMock.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect((await GET(req("v@x.com"))).status).toBe(503);
  });

  it.each(["stamp_events", "cards"] as const)(
    "503 when counting %s fails",
    async (table) => {
      mockTables({}, table);
      const res = await GET(req("v@x.com"));
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: "Upstream unavailable" });
    },
  );

  it("returns the contract shape with zeros for a vendor with no activity", async () => {
    const res = await GET(req("V@X.com"));
    expect(res.status).toBe(200);
    const body = contract.parse(await res.json());
    expect(body.generated_at).toBe(NOW);
    expect(body.metrics.map((m) => [m.key, m.value])).toEqual([
      ["visits_7d", "0"],
      ["rewards_7d", "0"],
      ["customers", "0"],
    ]);
  });

  it("counts stamps and visits as visits, redeems and won visits as rewards", async () => {
    mockTables({
      stamp_events: [
        event("stamp"),
        event("visit", { payload: { won: false } }),
        event("visit", { payload: { won: true } }),
        event("redeem"),
        event("regen"),
      ],
      cards: [card(), card()],
    });
    expect(await values()).toEqual({
      visits_7d: "3",
      rewards_7d: "2",
      customers: "2",
    });
  });

  it("includes Singapore midnight six days ago and excludes the instant before", async () => {
    mockTables({
      stamp_events: [
        event("stamp", { at: "2026-12-16T16:00:00.000Z" }),
        event("stamp", { at: "2026-12-16T15:59:59.999Z" }),
        event("redeem", { at: "2026-12-16T15:59:59.999Z" }),
      ],
    });
    expect(await values()).toMatchObject({ visits_7d: "1", rewards_7d: "0" });
  });

  it("never counts another vendor's rows", async () => {
    mockTables({
      stamp_events: [
        event("stamp", { vendor: "v2" }),
        event("redeem", { vendor: "v2" }),
        event("visit", { vendor: "v2", payload: { won: true } }),
      ],
      cards: [card("v2")],
    });
    expect(await values()).toEqual({
      visits_7d: "0",
      rewards_7d: "0",
      customers: "0",
    });
  });

  // The Stats page shows these figures on every plan, so the pushed
  // stats_window never narrows or hides them.
  it("gives a Free vendor all three metrics without reading the plan", async () => {
    mockTables({ stamp_events: [event("stamp")], cards: [card()] });
    expect(await values()).toEqual({
      visits_7d: "1",
      rewards_7d: "0",
      customers: "1",
    });
    expect(fromMock).not.toHaveBeenCalledWith("vendor_entitlements");
  });
});
