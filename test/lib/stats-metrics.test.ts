import { describe, expect, it } from "vitest";
import { bucketVisitsByDay } from "@/lib/stats-metrics";

describe("bucketVisitsByDay", () => {
  it("counts a 17:30 UTC visit on the next Singapore day", () => {
    const now = Date.parse("2026-07-10T04:00:00.000Z");
    const days = bucketVisitsByDay(
      [
        { created_at: "2026-07-09T17:30:00.000Z" },
        { created_at: "2026-07-09T15:59:00.000Z" },
      ],
      now,
    );
    expect(days).toHaveLength(30);
    expect(days.at(-1)).toEqual({ date: "2026-07-10", count: 1 });
    expect(days.at(-2)).toEqual({ date: "2026-07-09", count: 1 });
  });
});
