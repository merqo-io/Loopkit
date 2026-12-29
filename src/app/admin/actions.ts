"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { runAdminAction } from "@/lib/admin-runner";
import { redactPhones } from "@/lib/phone";
// eslint-disable-next-line no-restricted-imports -- admin reads rows across vendors that RLS hides; gated by requireAdmin
import { createServiceClient } from "@/lib/supabase/server";
import type { ActionResult } from "@merqo/ui/kit-api";

const setProgramActiveSchema = z.object({
  programId: z.uuid(),
  active: z.boolean(),
});

/**
 * Turn any vendor's program on or off. Uses the service-role client because RLS
 * scopes program UPDATE to the owning vendor. Input is checked before the runner
 * so a malformed id never reaches the audit log.
 */
export async function setProgramActive(
  programId: string,
  active: boolean,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = setProgramActiveSchema.safeParse({ programId, active });
  if (!parsed.success) return { success: false, error: "Invalid input" };

  const capability = parsed.data.active
    ? "loopkit.program.reactivate"
    : "loopkit.program.deactivate";
  return runAdminAction(
    capability,
    {
      targetId: parsed.data.programId,
      detail: { active: parsed.data.active },
    },
    async () => {
      const supabase = await createServiceClient();
      const { data: updated, error } = await supabase
        .from("programs")
        .update({ active: parsed.data.active })
        .eq("id", parsed.data.programId)
        .select("id")
        .maybeSingle();
      if (error || !updated) {
        console.error(
          "setProgramActive failed",
          error?.message ?? "no row updated",
        );
        return { success: false, error: "Could not update program" };
      }
      revalidatePath("/admin/programs");
      revalidatePath(`/admin/programs/${parsed.data.programId}`);
      return { success: true };
    },
  );
}

const removeCardSchema = z.object({ cardId: z.uuid(), reason: z.string() });

/**
 * Remove a customer's card (light moderation: a wrong number, an abusive
 * entry). Deleting the card cascades to every row that references it. The
 * runner refuses a missing reason and deletes nothing unless the audit row is
 * written first.
 */
export async function removeCard(
  cardId: string,
  reason: string,
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = removeCardSchema.safeParse({ cardId, reason });
  if (!parsed.success) return { success: false, error: "Invalid input" };

  const supabase = await createServiceClient();
  // Read before the delete: the audit row and the revalidated page both need the
  // program, and nothing links the two once the card row is gone.
  const { data: card, error: readError } = await supabase
    .from("cards")
    .select("program_id")
    .eq("id", parsed.data.cardId)
    .maybeSingle();
  if (readError) {
    console.error("removeCard read failed", readError.message);
    return { success: false, error: "Could not remove card" };
  }
  if (!card) return { success: false, error: "Card not found" };

  return runAdminAction(
    "loopkit.card.remove",
    {
      targetId: parsed.data.cardId,
      // Staff often quote the customer's number, and audit rows cannot be edited.
      reason: redactPhones(parsed.data.reason),
      detail: { program_id: card.program_id },
    },
    async () => {
      const { data: removed, error } = await supabase
        .from("cards")
        .delete()
        .eq("id", parsed.data.cardId)
        .select("id")
        .maybeSingle();
      if (error) {
        console.error("removeCard failed", error.message);
        return { success: false, error: "Could not remove card" };
      }
      if (!removed) return { success: false, error: "Card not found" };
      revalidatePath(`/admin/programs/${card.program_id}`);
      return { success: true };
    },
  );
}
