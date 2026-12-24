import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

export const vendorIdSchema = z.uuid();
export const customerTokenSchema = z.string().regex(/^[a-f0-9]{32}$/);

function cookieName(vendorId: string) {
  return "loopkit_customer_" + vendorIdSchema.parse(vendorId);
}

function deviceCookieName(vendorId: string) {
  return "loopkit_device_" + vendorIdSchema.parse(vendorId);
}

// The card token is printed on the card as its QR and code, so anyone who
// photographs it holds the token. The marker proves this browser was given the
// card after a phone-checked request, which a copied token cannot reproduce.
function deviceMarker(vendorId: string, token: string): string | null {
  const secret = process.env.STAMP_QR_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret)
    .update(`loopkit-device-v1:${vendorId}:${token}`)
    .digest("base64url");
}

export async function readCustomerProof(
  vendorId: string,
): Promise<string | null> {
  const store = await cookies();
  const parsed = customerTokenSchema.safeParse(
    store.get(cookieName(vendorId))?.value,
  );
  return parsed.success ? parsed.data : null;
}

/**
 * The saved card token, only when this browser also holds the matching device
 * marker. Use it wherever a card is opened without the phone being typed.
 */
export async function readDeviceProof(
  vendorId: string,
): Promise<string | null> {
  if (!vendorIdSchema.safeParse(vendorId).success) return null;
  const token = await readCustomerProof(vendorId);
  if (!token) return null;
  const expected = deviceMarker(vendorId, token);
  const store = await cookies();
  const given = store.get(deviceCookieName(vendorId))?.value;
  if (!expected || !given) return null;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? token : null;
}

/**
 * Every shop whose card this browser can open, capped at 20. Cookie names are
 * client input, so each passes the marker check before a caller touches the
 * database with it.
 */
export async function listDeviceProofs(): Promise<
  { vendorId: string; token: string }[]
> {
  const store = await cookies();
  const proofs: { vendorId: string; token: string }[] = [];
  for (const { name } of store.getAll()) {
    if (proofs.length >= 20) break;
    if (!name.startsWith("loopkit_customer_")) continue;
    const vendorId = name.slice("loopkit_customer_".length);
    const token = await readDeviceProof(vendorId);
    if (token) proofs.push({ vendorId, token });
  }
  return proofs;
}

export async function clearCustomerProof(vendorId: string): Promise<void> {
  const name = cookieName(vendorId);
  const store = await cookies();
  store.delete(name);
  store.delete(deviceCookieName(vendorId));
}

export async function saveCustomerProof(
  vendorId: string,
  token: string,
): Promise<void> {
  const name = cookieName(vendorId);
  const value = customerTokenSchema.parse(token);
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  };
  const store = await cookies();
  store.set(name, value, options);
  // Without a usable secret the card still saves; only auto-open is off.
  const marker = deviceMarker(vendorId, value);
  if (marker) store.set(deviceCookieName(vendorId), marker, options);
  else store.delete(deviceCookieName(vendorId));
}
