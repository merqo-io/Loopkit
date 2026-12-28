// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

const { requireAdminMock, createServiceClientMock } = vi.hoisted(() => ({
  requireAdminMock: vi.fn(),
  createServiceClientMock: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  unstable_rethrow: (error: unknown) => {
    if (error instanceof Error && error.message === "NEXT_NOT_FOUND") {
      throw error;
    }
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/admin", () => ({ requireAdmin: requireAdminMock }));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: createServiceClientMock,
}));

import AdminVendorsPage from "./(list)/page";
import AdminVendorDetailPage from "./[id]/page";

const VENDOR = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const NOBODY = "33333333-3333-4333-8333-333333333333";

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

const tables = (): Tables => ({
  programs: [
    {
      id: "p1",
      vendor_id: VENDOR,
      name: "Kopi Club",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "p2",
      vendor_id: VENDOR,
      name: "Old Toast Card",
      active: false,
      created_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "p9",
      vendor_id: OTHER,
      name: "Someone Else",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
    },
  ],
  cards: [
    { id: "c1", program_id: "p1", reward_count: 2, phone: "+6591234567" },
    { id: "c2", program_id: "p1", reward_count: 1, phone: "+6598765432" },
    { id: "c9", program_id: "p9", reward_count: 40, phone: "+6580000000" },
  ],
  stamp_events: [
    { id: "e1", card_id: "c1", kind: "stamp", created_at: "2026-03-01T00:00Z" },
    { id: "e2", card_id: "c2", kind: "stamp", created_at: "2026-03-02T00:00Z" },
    {
      id: "e3",
      card_id: "c2",
      kind: "redeem",
      created_at: "2026-03-03T00:00Z",
    },
    { id: "e9", card_id: "c9", kind: "stamp", created_at: "2026-09-01T00:00Z" },
  ],
  vendor_entitlements: [{ vendor_id: VENDOR, tier: "paid", valid_until: null }],
  admin_audit: [],
  vendor_profile: [{ vendor_id: VENDOR, stall_name: "Ah Seng Kopi" }],
});

type Query = { table: string; filtered: boolean };

// PostgREST caps a response, and a long `in` list outgrows the request URL.
const MAX_ROWS = 1000;
const MAX_IDS = 100;

/** Enough of a PostgREST builder to apply the filters the pages use. */
function fakeClient(data: Tables, failing: string[] = []) {
  const queries: Query[] = [];
  const emails: Record<string, string> = { [VENDOR]: "seng@shop.sg" };
  const from = (table: string) => {
    let rows = [...(data[table] ?? [])];
    let range: [number, number] = [0, MAX_ROWS - 1];
    let tooLong = false;
    const query = { table, filtered: false };
    queries.push(query);
    const answer = () =>
      failing.includes(table) || tooLong
        ? { data: null, count: null, error: { message: `${table} down` } }
        : {
            data: rows.slice(range[0], range[1] + 1).slice(0, MAX_ROWS),
            count: rows.length,
            error: null,
          };
    const builder = {
      select: () => builder,
      order: () => builder,
      or: () => builder,
      gte: () => builder,
      lt: () => builder,
      eq(column: string, value: unknown) {
        query.filtered = true;
        rows = rows.filter((row) => row[column] === value);
        return builder;
      },
      in(column: string, values: unknown[]) {
        query.filtered = true;
        tooLong ||= values.length > MAX_IDS;
        rows = rows.filter((row) => values.includes(row[column]));
        return builder;
      },
      range(start: number, end: number) {
        range = [start, end];
        return builder;
      },
      maybeSingle: async () => {
        const result = answer();
        return { ...result, data: result.data?.[0] ?? null };
      },
      then: (resolve: (result: ReturnType<typeof answer>) => unknown) =>
        Promise.resolve(answer()).then(resolve),
    };
    return builder;
  };
  const users = Object.entries(emails).map(([id, email]) => ({ id, email }));
  createServiceClientMock.mockResolvedValue({
    from,
    schema: () => ({ from }),
    auth: {
      admin: {
        listUsers: async () => ({ data: { users }, error: null }),
        getUserById: async (id: string) => ({
          data: { user: { email: emails[id] } },
          error: null,
        }),
      },
    },
  });
  return queries;
}

const list = async (searchParams: Record<string, string> = {}) =>
  render(
    await AdminVendorsPage({ searchParams: Promise.resolve(searchParams) }),
  );
const detail = async (id = VENDOR) =>
  render(await AdminVendorDetailPage({ params: Promise.resolve({ id }) }));
const rowOf = (text: string) => screen.getByText(text).closest("tr")!;
const fact = (label: string) =>
  screen.getByText(label, { selector: "dt" }).nextElementSibling!;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireAdminMock.mockResolvedValue({});
});
afterEach(() => vi.restoreAllMocks());

describe("admin vendors list", () => {
  it("lists each program owner with stall name, email, programs and tier", async () => {
    fakeClient(tables());

    await list();

    expect(screen.getByRole("link", { name: "Ah Seng Kopi" })).toHaveAttribute(
      "href",
      `/admin/vendors/${VENDOR}`,
    );
    const seng = within(rowOf("Ah Seng Kopi"));
    expect(seng.getByText("seng@shop.sg")).toBeInTheDocument();
    expect(seng.getByText("2")).toBeInTheDocument();
    expect(seng.getByText("Pro")).toBeInTheDocument();
    const other = within(rowOf("No stall name"));
    expect(other.getByText("Not set")).toBeInTheDocument();
    expect(other.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText(/Plans are managed in the merqo/)).toBeVisible();
    expect(screen.queryByText("Status")).not.toBeInTheDocument();
  });

  it("searches by stall name", async () => {
    fakeClient(tables());

    await list({ q: "seng" });

    expect(screen.getByText("Ah Seng Kopi")).toBeInTheDocument();
    expect(screen.queryByText("No stall name")).not.toBeInTheDocument();
  });

  it("says stall names failed instead of claiming there is none", async () => {
    fakeClient(tables(), ["vendor_profile"]);

    await list();

    expect(
      screen.getByText(/Stall names could not be loaded\./),
    ).toBeInTheDocument();
    expect(screen.queryByText("No stall name")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "seng@shop.sg" }),
    ).toBeInTheDocument();
  });

  it.each(["programs", "vendor_entitlements"])(
    "shows the failed state, not an empty one, when %s cannot be read",
    async (table) => {
      fakeClient(tables(), [table]);

      await list();

      expect(screen.getByRole("alert")).toHaveTextContent(/vendors/i);
      expect(screen.queryByText("No vendors yet")).not.toBeInTheDocument();
    },
  );

  it("refuses a non-admin before any service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(list()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });
});

describe("admin vendor page", () => {
  it("shows this vendor's six facts and links each program", async () => {
    const queries = fakeClient(tables());

    await detail();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Ah Seng Kopi",
    );
    expect(screen.getByText("seng@shop.sg")).toBeInTheDocument();
    // LoopKit has no vendor status, so the shared page must not report one.
    expect(screen.queryByText("No status")).not.toBeInTheDocument();
    expect(fact("Plan")).toHaveTextContent("Pro");
    expect(fact("Programs")).toHaveTextContent("2 in total, 1 active");
    expect(fact("Cards, one per customer per program")).toHaveTextContent("2");
    expect(fact("Stamps issued")).toHaveTextContent("2");
    expect(fact("Rewards redeemed")).toHaveTextContent("3");
    expect(fact("Last activity")).toHaveTextContent("Mar 2026");
    expect(
      screen.getByRole("link", { name: "Kopi Club is quiet" }),
    ).toHaveAttribute("href", "/admin/programs/p1");
    expect(
      screen.queryByRole("link", { name: "Old Toast Card is quiet" }),
    ).not.toBeInTheDocument();
    const kopi = screen.getByRole("link", { name: /Kopi Club\s*On/ });
    expect(kopi).toHaveAttribute("href", "/admin/programs/p1");
    expect(kopi).toHaveTextContent("On");
    expect(kopi).toHaveTextContent("2 customers");
    expect(kopi).toHaveTextContent("Quiet");
    const old = screen.getByRole("link", { name: /Old Toast Card/ });
    expect(old).toHaveTextContent("Off");
    expect(old).toHaveTextContent("0 customers");
    expect(screen.queryByText("Someone Else")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("9123");
    expect(screen.getByRole("link", { name: "All activity" })).toHaveAttribute(
      "href",
      `/admin/activity?vendor=${VENDOR}`,
    );
    for (const { table, filtered } of queries) {
      if (["programs", "cards", "stamp_events"].includes(table)) {
        expect(filtered, table).toBe(true);
      }
    }
  });

  it.each([
    ["an id that is not a UUID", "nope"],
    ["a vendor without programs", NOBODY],
  ])("is not found for %s", async (_name, id) => {
    fakeClient(tables());

    await expect(detail(id)).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("reads nothing for a bad id", async () => {
    await expect(detail("nope")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it("shows Not set for a vendor with no email", async () => {
    fakeClient(tables());

    await detail(OTHER);

    expect(screen.getByText("Not set")).toBeInTheDocument();
  });

  it("says stall names failed instead of claiming there is none", async () => {
    fakeClient(tables(), ["vendor_profile"]);

    await detail();

    expect(
      screen.getByText("Stall names could not be loaded."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No stall name")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "seng@shop.sg",
    );
  });

  it.each([
    "programs",
    "cards",
    "stamp_events",
    "vendor_entitlements",
    "admin_audit",
  ])("shows the failed state when %s cannot be read", async (table) => {
    fakeClient(tables(), [table]);

    await detail();

    expect(screen.getByRole("alert")).toHaveTextContent(/this vendor/i);
    expect(screen.queryByText("Kopi Club")).not.toBeInTheDocument();
  });

  it("refuses a non-admin before any service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(detail()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });
});

/** More of everything than one response or one `in` list can carry. */
function manyRows(): Tables {
  const data = tables();
  const others = Array.from({ length: MAX_ROWS }, (_, i) => `other-${i}`);
  const programs = Array.from({ length: MAX_ROWS + 1 }, (_, i) => ({
    id: `many-${i}`,
    vendor_id: VENDOR,
    name: `Program ${i}`,
    active: true,
    created_at: "2026-01-01T00:00:00Z",
  }));
  const cards = Array.from({ length: MAX_ROWS + 200 }, (_, i) => ({
    id: `card-${i}`,
    program_id: "many-0",
    reward_count: 1,
  }));
  data.programs = programs;
  data.cards = cards;
  data.stamp_events = cards.map((card, i) => ({
    id: `event-${i}`,
    card_id: card.id,
    kind: "stamp",
    created_at: "2026-03-01T00:00Z",
  }));
  // The vendor's own rows come last, past the first response.
  data.vendor_entitlements = [
    ...others.map((id) => ({ vendor_id: id, tier: "free", valid_until: null })),
    { vendor_id: VENDOR, tier: "paid", valid_until: null },
  ];
  data.vendor_profile = [
    ...others.map((id) => ({ vendor_id: id, stall_name: id })),
    { vendor_id: VENDOR, stall_name: "Ah Seng Kopi" },
  ];
  return data;
}

describe("admin vendor reads past one response", () => {
  it("counts every program, card, stamp and reward on the vendor page", async () => {
    fakeClient(manyRows());

    await detail();

    expect(fact("Programs")).toHaveTextContent("1001 in total, 1001 active");
    expect(fact("Cards, one per customer per program")).toHaveTextContent(
      "1200",
    );
    expect(fact("Stamps issued")).toHaveTextContent("1200");
    expect(fact("Rewards redeemed")).toHaveTextContent("1200");
    expect(fact("Plan")).toHaveTextContent("Pro");
  });

  it("counts every program and finds the plan and stall name on the list", async () => {
    fakeClient(manyRows());

    await list();

    const seng = within(rowOf("Ah Seng Kopi"));
    expect(seng.getByText("1001")).toBeInTheDocument();
    expect(seng.getByText("Pro")).toBeInTheDocument();
  });
});
