import { describe, it, expect } from "vitest";
import { normalizePhone, maskPhone, redactPhones } from "@/lib/phone";

describe("normalizePhone", () => {
  it.each([
    ["91234567", "+6591234567"],
    ["+65 9123 4567", "+6591234567"],
    ["6591234567", "+6591234567"],
    ["8123-4567", "+6581234567"],
  ])("normalizes %s", (raw, out) => {
    expect(normalizePhone(raw)).toEqual({ ok: true, phone: out });
  });
  it.each(["123", "0123456789", "12345678", "abc", ""])("rejects %s", (raw) =>
    expect(normalizePhone(raw)).toEqual({ ok: false }),
  );
});

describe("maskPhone", () => {
  it("keeps the first 4 local digits and masks the rest", () => {
    expect(maskPhone("+6591234567")).toBe("9123 ****");
    expect(maskPhone("91234567")).toBe("9123 ****");
  });

  it("returns the input unchanged when it is too short to mask", () => {
    expect(maskPhone("123")).toBe("123");
  });
});

describe("redactPhones", () => {
  const gone = "[phone removed]";

  it.each([
    "91234567",
    "9123 4567",
    "9123-4567",
    "9123.4567",
    "9123\u20134567",
    "9123\u200b4567",
    "9123\u00004567",
    "+65 9123 4567",
    "(65) 9123 4567",
    "+(65) 9123-4567",
    "6591234567",
  ])("removes all of %j", (number) => {
    expect(redactPhones(number)).toBe(gone);
    expect(redactPhones(`call ${number} now`)).toBe(`call ${gone} now`);
  });

  it.each([
    ["tel:91234567.", `tel:${gone}.`],
    ["no91234567x", `no${gone}x`],
    ["(91234567)", `(${gone})`],
    ["91234567, then 8123 4567", `${gone}, then ${gone}`],
    ["91234567/98765432", `${gone}/${gone}`],
    ["91234567 98765432", gone],
    ["on 2026-12-27 91234567", `on 2026-12-27 ${gone}`],
    ["27/12/2026 9123 4567", `27/12/2026 ${gone}`],
  ])("removes every number in %j", (text, out) => {
    expect(redactPhones(text)).toBe(out);
  });

  it.each([
    "3 stamps and 2 cards",
    "1234567",
    "1234 stamps then 5678 cards",
    "added 2026-12-27",
    "added 27/12/2026, seen 27-12-2026 and 27.12.2026",
    "ref 1234567890123456",
    "wrong number",
  ])("keeps %j", (text) => {
    expect(redactPhones(text)).toBe(text);
  });

  it("stays quick on a long run of separators", () => {
    const text = `1${" -(".repeat(20000)}x`;
    expect(redactPhones(text)).toBe(text);
  });
});

describe("redactPhones on disguised numbers", () => {
  const gone = "[phone removed]";

  it.each([
    "[9123] 4567",
    "9123[4567]",
    "{9123}4567",
    "9123\u22124567",
    "9123\ufe0f4567",
    "9123\u034f4567",
    "9123\u115f4567",
    "９１２３４５６７",
    "９１２３ 4567",
    "٩١٢٣٤٥٦٧",
    "9123_4567",
    "9123·4567",
    "9123*4567",
    "9123/4567",
    "9123,4567",
    "+65 9123/4567",
  ])("leaves no digit of %j", (number) => {
    const out = redactPhones(`call ${number} now`);

    expect(out).toContain(gone);
    expect(out).not.toMatch(/\p{Nd}/u);
  });

  it.each(["[", "{", "("])("leaves the sentence its %s", (bracket) => {
    expect(redactPhones(`${bracket}91234567 and more`)).toBe(
      `${bracket}${gone} and more`,
    );
  });

  it.each([
    "10,000,000",
    "paid 1,234,567.00",
    "27/12/2026",
    "123/4567",
    "12345,678",
    "id 550e8400-e29b-41d4-a716-446655440000",
    "ids 12345678-1234-1234-1234-123456789012, 00000000-0000-4000-8000-000000000001",
    "550E8400-E29B-41D4-A716-446655440000",
  ])("keeps %j", (text) => {
    expect(redactPhones(text)).toBe(text);
  });

  it("removes a number next to a UUID", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";

    expect(redactPhones(`9123 4567 ${id} 8123 4567`)).toBe(
      `${gone} ${id} ${gone}`,
    );
  });

  it.each([
    ["separators", `1${" -([{_*".repeat(30000)}x`],
    ["short groups", "1234,".repeat(40000)],
    ["slashes", "1234/".repeat(40000)],
    ["digits", "1".repeat(200000)],
    ["openers", "([{+".repeat(50000)],
    ["invisibles", `1${"\ufe0f".repeat(200000)}x`],
    ["hex", "abcdef12-".repeat(25000)],
    ["date shapes", "1-1-".repeat(50000)],
  ])("stays quick on 200k characters of %s", (_name, text) => {
    const started = performance.now();

    redactPhones(text);

    expect(performance.now() - started).toBeLessThan(2000);
  });
});
