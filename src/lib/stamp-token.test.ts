import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { signStampToken, verifyStampToken } from "./stamp-token";

const program = "00560000-0000-4000-8000-000000000010";

beforeEach(() => {
  vi.stubEnv("STAMP_QR_SECRET", "s".repeat(40));
});

describe("stamp token", () => {
  it("round-trips the program and a fresh nonce", () => {
    const a = verifyStampToken(signStampToken(program));
    const b = verifyStampToken(signStampToken(program));
    expect(a).toMatchObject({ ok: true, programId: program });
    expect(a.ok && b.ok && a.nonce !== b.nonce).toBe(true);
  });

  it("expires after the ttl", () => {
    const now = new Date("2026-12-03T10:00:00Z");
    const token = signStampToken(program, now);
    expect(verifyStampToken(token, new Date(now.getTime() + 89_000)).ok).toBe(
      true,
    );
    expect(verifyStampToken(token, new Date(now.getTime() + 91_000))).toEqual({
      ok: false,
      reason: "expired",
    });
  });

  it("rejects a tampered payload", () => {
    const [, sig] = signStampToken(program).split(".");
    const other = signStampToken("00560000-0000-4000-8000-000000000011");
    const forged = `${other.split(".")[0]}.${sig}`;
    expect(verifyStampToken(forged)).toEqual({ ok: false, reason: "invalid" });
  });

  it("rejects a token signed with another secret", () => {
    const token = signStampToken(program);
    vi.stubEnv("STAMP_QR_SECRET", "x".repeat(40));
    expect(verifyStampToken(token)).toEqual({ ok: false, reason: "invalid" });
  });

  it.each(["", "abc", "a.b.c", "a.", ".b"])("rejects garbage %j", (value) => {
    expect(verifyStampToken(value)).toEqual({ ok: false, reason: "invalid" });
  });

  it("refuses to sign without a strong secret", () => {
    vi.stubEnv("STAMP_QR_SECRET", "short");
    expect(() => signStampToken(program)).toThrow();
  });
});
