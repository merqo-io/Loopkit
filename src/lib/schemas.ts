import { z } from "zod";

export const supportMessageSchema = z.object({
  category: z.enum(["program", "customers", "billing", "other"]),
  body: z.string().trim().min(1, "Tell us what's wrong").max(2000),
});
export type SupportMessageInput = z.infer<typeof supportMessageSchema>;

export const SUPPORT_CATEGORY_LABELS: Record<
  SupportMessageInput["category"],
  string
> = {
  program: "Program / cards",
  customers: "Customers",
  billing: "Pro plan",
  other: "Something else",
};

// Route/action boundaries

export const authCallbackQuerySchema = z.object({
  code: z.string().min(1).max(512),
});

// Same-origin relative path only: a leading "//" or backslash would leave the site.
export const redirectPathSchema = z
  .string()
  .max(512)
  .regex(/^\/(?![/\\])/);
