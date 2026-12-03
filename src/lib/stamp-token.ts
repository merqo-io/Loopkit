import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const STAMP_TOKEN_TTL_SECONDS = 90;

const payloadSchema = z.object({
  p: z.uuid(),
  e: z.number().int(),
  n: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
});

export type StampTokenResult =
  | { ok: true; programId: string; nonce: string }
  | { ok: false; reason: "invalid" | "expired" };

function secret(): string {
  const value = process.env.STAMP_QR_SECRET;
  if (!value || value.length < 32) throw new Error("STAMP_QR_SECRET not set");
  return value;
}

function mac(body: string): Buffer {
  return createHmac("sha256", secret()).update(body).digest();
}

export function signStampToken(programId: string, now = new Date()): string {
  const payload = {
    p: programId,
    e: Math.floor(now.getTime() / 1000) + STAMP_TOKEN_TTL_SECONDS,
    n: randomBytes(12).toString("base64url"),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body).toString("base64url")}`;
}

export function verifyStampToken(
  token: string,
  now = new Date(),
): StampTokenResult {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined)
    return { ok: false, reason: "invalid" };
  const given = Buffer.from(sig, "base64url");
  const expected = mac(body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return { ok: false, reason: "invalid" };
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const payload = payloadSchema.safeParse(json);
  if (!payload.success) return { ok: false, reason: "invalid" };
  if (payload.data.e * 1000 <= now.getTime())
    return { ok: false, reason: "expired" };
  return { ok: true, programId: payload.data.p, nonce: payload.data.n };
}
