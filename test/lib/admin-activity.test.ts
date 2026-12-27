import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminActivityState } from "@merqo/ui/admin";

const { createServiceClientMock } = vi.hoisted(() => ({
  createServiceClientMock: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: createServiceClientMock,
}));

import { listActivity } from "@/lib/admin-activity";

const VENDOR = "11111111-1111-4111-8111-111111111111";
const PROGRAM = "22222222-2222-4222-8222-222222222222";
const GONE = "33333333-3333-4333-8333-333333333333";
const CARD = "44444444-4444-4444-8444-444444444444";

const state = (over: Partial<AdminActivityState> = {}): AdminActivityState => ({
  action: null,
  from: null,
  to: null,
  page: 1,
  ...over,
});

type Result = {
  data?: unknown;
  count?: number | null;
  error: { code?: string; message: string } | null;
};
type Calls = [string, ...unknown[]][];

/**
 * A query builder per `from()`. `admin_audit` answers from a queue; `programs`
 * answers its first range with `programs` and the next with nothing.
 */
function fakeClient(
  audit: Result[],
  programs: { id: string; name?: string }[] = [],
) {
  const queries: { table: string; calls: Calls }[] = [];
  const getUserById = vi.fn(async (id: string) => ({
    data: { user: { email: `${id.slice(0, 4)}@shop.sg` } },
    error: null,
  }));
  createServiceClientMock.mockResolvedValue({
    auth: { admin: { getUserById } },
    from(table: string) {
      const calls: Calls = [];
      queries.push({ table, calls });
      const answer = (): Result => {
        if (table === "admin_audit") return audit.shift()!;
        const start = calls.find(([name]) => name === "range")?.[1];
        return { data: start === 0 ? programs : [], error: null };
      };
      const builder: Record<string, unknown> = {
        then: (resolve: (r: Result) => unknown) => resolve(answer()),
      };
      for (const method of [
        "select",
        "eq",
        "in",
        "or",
        "gte",
        "lt",
        "order",
        "range",
      ]) {
        builder[method] = (...args: unknown[]) => {
          calls.push([method, ...args]);
          return builder;
        };
      }
      return builder;
    },
  });
  const auditCalls = () =>
    queries.filter((q) => q.table === "admin_audit").map((q) => q.calls);
  return { queries, auditCalls };
}

const row = (over: Record<string, unknown>) => ({
  id: "a1",
  admin_id: VENDOR,
  action: "loopkit.program.deactivate",
  target_id: PROGRAM,
  detail: null,
  created_at: "2026-12-01T00:00:00Z",
  ...over,
});
const page = (rows: unknown[], count = rows.length): Result => ({
  data: rows,
  count,
  error: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("listActivity", () => {
  it("filters, pages and orders in SQL", async () => {
    const { auditCalls } = fakeClient([page([], 60)]);

    const result = await listActivity(
      state({
        action: "loopkit.card.remove",
        from: "2026-12-01",
        to: "2026-12-01",
        page: 3,
      }),
    );

    expect(result).toEqual({ rows: [], total: 60 });
    expect(auditCalls()[0]).toEqual([
      ["select", expect.any(String), { count: "exact" }],
      ["eq", "action", "loopkit.card.remove"],
      ["gte", "created_at", "2026-11-30T16:00:00.000Z"],
      ["lt", "created_at", "2026-12-01T16:00:00.000Z"],
      ["order", "created_at", { ascending: false }],
      ["order", "id", { ascending: false }],
      ["range", 50, 74],
    ]);
  });

  it("counts again when the page is past the last row", async () => {
    const { auditCalls } = fakeClient([
      {
        data: null,
        count: null,
        error: { code: "PGRST103", message: "range" },
      },
      { data: null, count: 4, error: null },
    ]);

    await expect(listActivity(state({ page: 9 }))).resolves.toEqual({
      rows: [],
      total: 4,
    });
    expect(auditCalls()[1][0]).toEqual([
      "select",
      expect.any(String),
      { count: "exact", head: true },
    ]);
  });

  it("narrows to a vendor, their programs and those programs' cards", async () => {
    const { queries, auditCalls } = fakeClient([page([])], [{ id: PROGRAM }]);

    const result = await listActivity(state({ vendor: VENDOR }));

    expect(queries[0].calls).toContainEqual(["eq", "vendor_id", VENDOR]);
    expect(auditCalls()[0]).toContainEqual([
      "or",
      `target_id.eq.${VENDOR},admin_id.eq.${VENDOR},target_id.in.(${PROGRAM}),detail->>program_id.in.(${PROGRAM})`,
    ]);
    expect(result?.vendorName).toBe("1111@shop.sg");
  });

  it("narrows a vendor with no program to their own rows", async () => {
    const { auditCalls } = fakeClient([page([])]);

    await listActivity(state({ vendor: VENDOR }));

    expect(auditCalls()[0]).toContainEqual([
      "or",
      `target_id.eq.${VENDOR},admin_id.eq.${VENDOR}`,
    ]);
  });

  it.each(["!unrecognised", "nope", `${VENDOR},id.neq.x`])(
    "gives an empty log, and reads nothing, for the vendor %s",
    async (vendor) => {
      await expect(listActivity(state({ vendor }))).resolves.toEqual({
        rows: [],
        total: 0,
        vendorName: null,
      });
      expect(createServiceClientMock).not.toHaveBeenCalled();
    },
  );

  it("names programs, links what still exists and shows only known detail", async () => {
    fakeClient(
      [
        page([
          row({ id: "a1" }),
          row({
            id: "a2",
            action: "loopkit.card.remove",
            target_id: CARD,
            detail: {
              program_id: PROGRAM,
              reason: "wrong number",
              outcome: "completed",
              phone: "+6591234567",
            },
          }),
          row({
            id: "a3",
            action: "remove_card",
            target_id: CARD,
            detail: { program_id: GONE },
          }),
          row({
            id: "a4",
            action: "merqo_vendor_provision",
            target_id: VENDOR,
            detail: {
              actor: "merqo_system",
              already_existed: false,
              plan: "free",
            },
          }),
          row({
            id: "a5",
            action: "set_program_active",
            detail: { active: true },
          }),
        ]),
      ],
      [{ id: PROGRAM, name: "Kopi Club" }],
    );

    const result = await listActivity(state());
    const [program, removed, orphan, merqo, legacy] = result!.rows;

    expect(program).toMatchObject({
      actor: "1111@shop.sg",
      target: "Kopi Club",
      targetHref: `/admin/programs/${PROGRAM}`,
    });
    expect(removed).toMatchObject({
      target: "Card in Kopi Club",
      targetHref: `/admin/programs/${PROGRAM}`,
      reason: "wrong number",
      outcome: "completed",
    });
    expect(JSON.stringify(removed)).not.toContain("+6591234567");
    expect(orphan.target).toBe(CARD);
    expect(orphan).not.toHaveProperty("targetHref");
    expect(merqo).toMatchObject({
      actor: "merqo (system)",
      target: VENDOR,
      detail: "Plan: free, Already set up: no",
    });
    expect(legacy.detail).toBe("Turned on");
  });

  it.each([
    ["the log", [{ data: null, error: { message: "boom" } }]],
    ["nothing at all", []],
  ])("returns null when it cannot read %s", async (_name, results) => {
    fakeClient(results);
    if (!results.length) {
      createServiceClientMock.mockRejectedValue(new Error("down"));
    }

    await expect(listActivity(state())).resolves.toBeNull();
  });
});
