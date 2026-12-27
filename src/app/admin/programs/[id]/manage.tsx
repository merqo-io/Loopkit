"use client";

import { AdminActionDialog, EmptyState } from "@merqo/ui";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setProgramActive, removeCard } from "@/app/admin/actions";
import { admin } from "@/lib/admin-manifest";

type ManageCard = {
  id: string;
  phone: string;
  stamp_count: number;
  reward_count: number;
};

/** Active toggle for the whole program + a per-card Remove control. */
export function Manage({
  program,
  cards,
  stampsRequired,
}: {
  program: { id: string; name: string; active: boolean };
  cards: ManageCard[];
  stampsRequired: number;
}) {
  return (
    <div className="space-y-6">
      <ActiveToggle program={program} />
      <div className="rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-5 py-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Cards
        </div>
        {cards.length === 0 ? (
          <EmptyState title="No cards yet." className="m-4 py-6">
            Customers who join this program will show here.
          </EmptyState>
        ) : (
          <ul className="divide-y">
            {cards.map((card) => (
              <li
                key={card.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium">{card.phone}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {card.stamp_count}/{stampsRequired} stamps
                    {card.reward_count > 0 &&
                      ` · ${card.reward_count} reward${card.reward_count === 1 ? "" : "s"}`}
                  </p>
                </div>
                <RemoveCardButton card={card} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ActiveToggle({
  program,
}: {
  program: { id: string; name: string; active: boolean };
}) {
  const router = useRouter();
  const nextActive = !program.active;

  async function run() {
    const result = await setProgramActive(program.id, nextActive);
    if (result.success) {
      toast.success(
        `${program.name} is now ${nextActive ? "active" : "inactive"}.`,
      );
      router.refresh();
    }
    return result;
  }

  if (program.active) {
    return (
      <AdminActionDialog
        capability={admin.capabilities["loopkit.program.deactivate"]}
        triggerLabel="Deactivate program"
        title={`Deactivate ${program.name}?`}
        consequence="Customers will not be able to check their stamps until it is reactivated."
        confirmLabel="Deactivate"
        pendingLabel="Saving…"
        className="min-h-11 rounded-xl"
        onAction={run}
      />
    );
  }
  // Low risk runs on the first press, so the consequence sits beside the button.
  return (
    <div className="space-y-2">
      <AdminActionDialog
        capability={admin.capabilities["loopkit.program.reactivate"]}
        triggerLabel="Reactivate program"
        triggerVariant="default"
        pendingLabel="Saving…"
        className="min-h-11 rounded-xl"
        onAction={run}
      />
      <p className="text-sm text-muted-foreground">
        Customers will be able to check their stamps again.
      </p>
    </div>
  );
}

function RemoveCardButton({ card }: { card: ManageCard }) {
  const router = useRouter();

  async function run({ reason }: { reason?: string }) {
    const result = await removeCard(card.id, reason ?? "");
    if (result.success) {
      toast.success(`Removed ${card.phone}'s card.`);
      router.refresh();
    }
    return result;
  }

  return (
    <AdminActionDialog
      capability={admin.capabilities["loopkit.card.remove"]}
      confirmPhrase={card.phone}
      triggerLabel={`Remove card ${card.phone}`}
      triggerVariant="outline"
      title="Remove this card?"
      description="Your reason is saved with this action in the activity log. Phone numbers are removed from it."
      consequence={`Remove ${card.phone}'s card? This deletes their stamps and history for this shop. It cannot be undone.`}
      confirmLabel="Remove"
      pendingLabel="Removing…"
      className="min-h-11 rounded-xl"
      onAction={run}
    />
  );
}
