import { z } from "zod";

const isoDate = z.string().datetime({ offset: true });

/**
 * Wire contract for merqo's entitlement push (POST /api/merqo/entitlement).
 * Copied verbatim from merqo's `src/lib/entitlements/contract.ts`; keep the
 * two in step.
 *
 * "starter" is a retired tier still accepted on the wire so deploy order
 * across repos does not matter; it is normalised to the Pro path (the same
 * as qkit) before the per-kit check, so it never lands as Free.
 */
export const entitlementPayloadSchema = z
  .object({
    email: z.string().email(),
    kit: z.string().min(1),
    tier: z.enum(["free", "starter", "qkit", "paid"]),
    founder: z.boolean(),
    stats_window: z.enum(["24h", "90d"]),
    event_pass: z.object({ starts_at: isoDate, ends_at: isoDate }).nullable(),
    valid_until: isoDate.nullable(),
    issued_at: isoDate,
  })
  .transform((p) =>
    p.tier === "starter"
      ? { ...p, tier: p.kit === "qkit" ? ("qkit" as const) : ("paid" as const) }
      : p,
  )
  .refine(
    (p) =>
      p.kit === "qkit"
        ? p.tier !== "paid"
        : p.tier === "free" || p.tier === "paid",
    { message: "tier is not valid for this kit", path: ["tier"] },
  );
