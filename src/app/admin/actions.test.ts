import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const {
  requireAdminMock,
  createServiceClientMock,
  recordAuditMock,
  revalidatePathMock,
} = vi.hoisted(() => ({
  requireAdminMock: vi.fn(),
  createServiceClientMock: vi.fn(),
  recordAuditMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock("@/lib/admin", () => ({ requireAdmin: requireAdminMock }));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: createServiceClientMock,
}));
vi.mock("@/lib/admin-audit", () => ({ recordAudit: recordAuditMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));

import { removeCard, setProgramActive } from "./actions";

const PROGRAM_ID = "11111111-1111-4111-8111-111111111111";
const CARD_ID = "22222222-2222-4222-8222-222222222222";

type Result = { data?: unknown; error: { message: string } | null };

// One query builder per `from()` call, each resolving to the next queued result.
function fakeClient(...results: Result[]) {
  const queries: {
    table: string;
    calls: [string, ...unknown[]][];
  }[] = [];
  createServiceClientMock.mockResolvedValue({
    from(table: string) {
      const result = results[queries.length];
      const query = { table, calls: [] as [string, ...unknown[]][] };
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
  return queries;
}

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue({ user: { id: "admin1" } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("setProgramActive", () => {
  const valid = () => form({ programId: PROGRAM_ID, active: "false" });

  it("updates the program, records the audit row and revalidates", async () => {
    const queries = fakeClient({ data: { id: PROGRAM_ID }, error: null });

    await expect(setProgramActive(valid())).resolves.toEqual({
      success: true,
    });

    expect(queries[0].table).toBe("programs");
    expect(queries[0].calls).toContainEqual(["update", { active: false }]);
    expect(queries[0].calls).toContainEqual(["eq", "id", PROGRAM_ID]);
    expect(recordAuditMock).toHaveBeenCalledWith(
      "admin1",
      "set_program_active",
      PROGRAM_ID,
      { active: false },
    );
    expect(revalidatePathMock.mock.calls).toEqual([
      ["/admin/programs"],
      [`/admin/programs/${PROGRAM_ID}`],
    ]);
  });

  it("rejects a non-admin before creating a service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(setProgramActive(valid())).rejects.toThrow("NEXT_NOT_FOUND");

    expect(createServiceClientMock).not.toHaveBeenCalled();
    expect(recordAuditMock).not.toHaveBeenCalled();
  });

  it.each([
    ["a non-uuid program id", { programId: "nope", active: "true" }],
    ["an unknown active value", { programId: PROGRAM_ID, active: "yes" }],
  ])("rejects %s without touching the database", async (_name, fields) => {
    await expect(setProgramActive(form(fields))).resolves.toEqual({
      success: false,
      error: "Invalid input",
    });
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it.each([
    ["no row matches", { data: null, error: null }],
    ["the update fails", { data: null, error: { message: "db down" } }],
  ])("returns an error when %s", async (_name, result) => {
    fakeClient(result);

    await expect(setProgramActive(valid())).resolves.toEqual({
      success: false,
      error: "Could not update program",
    });
    expect(recordAuditMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});

describe("removeCard", () => {
  const valid = () => form({ cardId: CARD_ID });
  const found = { data: { program_id: PROGRAM_ID }, error: null };

  it("deletes the card, records the audit row and revalidates", async () => {
    const queries = fakeClient(found, { error: null });

    await expect(removeCard(valid())).resolves.toEqual({ success: true });

    expect(queries[1].table).toBe("cards");
    expect(queries[1].calls).toEqual([["delete"], ["eq", "id", CARD_ID]]);
    expect(recordAuditMock).toHaveBeenCalledWith(
      "admin1",
      "remove_card",
      CARD_ID,
      { program_id: PROGRAM_ID },
    );
    expect(revalidatePathMock.mock.calls).toEqual([
      [`/admin/programs/${PROGRAM_ID}`],
    ]);
  });

  it("rejects a non-admin before creating a service client", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(removeCard(valid())).rejects.toThrow("NEXT_NOT_FOUND");

    expect(createServiceClientMock).not.toHaveBeenCalled();
    expect(recordAuditMock).not.toHaveBeenCalled();
  });

  it("rejects a non-uuid card id without touching the database", async () => {
    await expect(removeCard(form({ cardId: "nope" }))).resolves.toEqual({
      success: false,
      error: "Invalid input",
    });
    expect(createServiceClientMock).not.toHaveBeenCalled();
  });

  it("returns an error without deleting when the card is missing", async () => {
    const queries = fakeClient({ data: null, error: null });

    await expect(removeCard(valid())).resolves.toEqual({
      success: false,
      error: "Card not found",
    });
    expect(queries).toHaveLength(1);
    expect(recordAuditMock).not.toHaveBeenCalled();
  });

  it("returns an error when the delete fails", async () => {
    fakeClient(found, { error: { message: "db down" } });

    await expect(removeCard(valid())).resolves.toEqual({
      success: false,
      error: "Could not remove card",
    });
    expect(recordAuditMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
