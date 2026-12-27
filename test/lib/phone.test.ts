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
