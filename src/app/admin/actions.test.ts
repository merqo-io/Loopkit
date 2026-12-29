import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { requireAdminMock, createServiceClientMock, revalidatePathMock } =
  vi.hoisted(() => ({
    requireAdminMock: vi.fn(),
    createServiceClientMock: vi.fn(),
    revalidatePathMock: vi.fn(),
  }));

vi.mock("@/lib/admin", () => ({ requireAdmin: requireAdminMock }));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: createServiceClientMock,
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));

import { removeCard, setProgramActive } from "./actions";

const PROGRAM_ID = "11111111-1111-4111-8111-111111111111";
const CARD_ID = "22222222-2222-4222-8222-222222222222";

type Result = { data?: unknown; error: { message: string } | null };
type Query = { table: string; calls: [string, ...unknown[]][] };
type AuditRow = {
  admin_id: string;
  action: string;
  target_id: string | null;
  detail: Record<string, unknown>;
};

/**
 * `admin_audit` inserts are captured apart; every other query resolves to the
 * next queued result.
 */
function fakeClient(results: Result[], auditError: Result["error"] = null) {
  const queries: Query[] = [];
  const audit: AuditRow[] = [];
  createServiceClientMock.mockResolvedValue({
    from(table: string) {
      if (table === "admin_audit") {
        return {
          insert: async (row: AuditRow) => {
            audit.push(row);
            return { error: auditError };
          },
        };
      }
      const result = results[queries.length];
      const query: Query = { table, calls: [] };
      queries.push(query);
      const builder: Record<string, unknown> = {
        then: (resolve: (r: Result) => unknown) => resolve(result),
      };
      for (const method of [
        "select",
        "update",
        "delete",
        "eq",
        "maybeSingle",
      ]) {
        builder[method] = (...args: unknown[]) => {
          query.calls.push([method, ...args]);
          return builder;
        };
      }
      return builder;
    },
  });
  return { queries, audit };
}

const found = { data: { id: PROGRAM_ID }, error: null };
const card = { data: { program_id: PROGRAM_ID }, error: null };
const removed = { data: { id: CARD_ID }, error: null };
const boom = { data: null, error: { message: "boom" } };

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue({ user: { id: "admin-1" } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("setProgramActive", () => {
  it.each([
    [false, "loopkit.program.deactivate"],
    [true, "loopkit.program.reactivate"],
  ])("writes active=%s and audits it as %s", async (active, action) => {
    const { queries, audit } = fakeClient([found]);

    await expect(setProgramActive(PROGRAM_ID, active)).resolves.toEqual({
      success: true,
    });

    expect(queries[0].table).toBe("programs");
    expect(queries[0].calls).toContainEqual(["update", { active }]);
    expect(queries[0].calls).toContainEqual(["eq", "id", PROGRAM_ID]);
    expect(audit).toEqual([
      {
        admin_id: "admin-1",
        action,
        target_id: PROGRAM_ID,
        detail: { active },
      },
    ]);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/programs");
    expect(revalidatePathMock).toHaveBeenCalledWith(
      `/admin/programs/${PROGRAM_ID}`,
    );
  });

  it("rejects a non-admin before creating a service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(setProgramActive(PROGRAM_ID, true)).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it("rejects invalid input without touching the database", async () => {
    await expect(setProgramActive("nope", true)).resolves.toEqual({
      success: false,
      error: "Invalid input",
    });
    await expect(
      setProgramActive(PROGRAM_ID, "false" as unknown as boolean),
    ).resolves.toEqual({ success: false, error: "Invalid input" });
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it.each([
    ["no row was updated", { data: null, error: null }],
    ["the update errors", boom],
  ])("fails and audits nothing when %s", async (_name, result) => {
    const { audit } = fakeClient([result]);

    await expect(setProgramActive(PROGRAM_ID, false)).resolves.toEqual({
      success: false,
      error: "Could not update program",
    });
    expect(audit).toEqual([]);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});

describe("removeCard", () => {
  it("audits before and after deleting, with ids and the reason only", async () => {
    const { queries, audit } = fakeClient([card, removed]);

    await expect(removeCard(CARD_ID, " wrong number ")).resolves.toEqual({
      success: true,
    });

    expect(queries[1].calls).toContainEqual(["delete"]);
    expect(queries[1].calls).toContainEqual(["eq", "id", CARD_ID]);
    expect(audit.map((row) => row.detail.outcome)).toEqual([
      "started",
      "completed",
    ]);
    expect(audit[0]).toMatchObject({
      admin_id: "admin-1",
      action: "loopkit.card.remove",
      target_id: CARD_ID,
    });
    expect(audit[0].detail).toEqual({
      program_id: PROGRAM_ID,
      reason: "wrong number",
      outcome: "started",
      correlationId: audit[1].detail.correlationId,
    });
    expect(revalidatePathMock).toHaveBeenCalledWith(
      `/admin/programs/${PROGRAM_ID}`,
    );
  });

  it.each([
    [
      "wrong number, is +65 9123-4567 not 81234567",
      "wrong number, is [phone removed] not [phone removed]",
    ],
    ["9123 4567", "[phone removed]"],
  ])("never writes the phone number in %j", async (reason, stored) => {
    const { audit } = fakeClient([card, removed]);

    await removeCard(CARD_ID, reason);

    expect(audit.map((row) => row.detail.reason)).toEqual([stored, stored]);
    expect(JSON.stringify(audit)).not.toMatch(/9123|4567|8123/);
  });

  it("refuses a removal without a reason and deletes nothing", async () => {
    const { queries, audit } = fakeClient([card, removed]);

    const result = await removeCard(CARD_ID, "   ");

    expect(result.success).toBe(false);
    expect(queries).toHaveLength(1);
    expect(audit).toEqual([]);
  });

  it("does not delete when the started audit row cannot be written", async () => {
    const { queries } = fakeClient([card, removed], { message: "down" });

    const result = await removeCard(CARD_ID, "wrong number");

    expect(result.success).toBe(false);
    expect(queries).toHaveLength(1);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it("rejects a non-admin before creating a service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(removeCard(CARD_ID, "x")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it("rejects a non-uuid card id without touching the database", async () => {
    await expect(removeCard("nope", "x")).resolves.toEqual({
      success: false,
      error: "Invalid input",
    });
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      "the card is missing",
      [{ data: null, error: null }],
      "Card not found",
      [],
    ],
    ["the card cannot be read", [boom], "Could not remove card", []],
    [
      "the delete errors",
      [card, boom],
      "Could not remove card",
      ["started", "failed"],
    ],
    [
      "the card vanished before the delete",
      [card, { data: null, error: null }],
      "Card not found",
      ["started", "failed"],
    ],
  ])("fails when %s", async (_name, results, error, outcomes) => {
    const { audit } = fakeClient(results);

    await expect(removeCard(CARD_ID, "x")).resolves.toEqual({
      success: false,
      error,
    });
    expect(audit.map((row) => row.detail.outcome)).toEqual(outcomes);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
