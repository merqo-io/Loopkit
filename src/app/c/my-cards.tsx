import Link from "next/link";
import { ElevatedCard, EmptyState } from "@merqo/ui";
import { Button } from "@merqo/ui/primitives";
import { CustomerShell } from "@/components/customer-shell";
import { loadSavedCards } from "./saved-cards";

export async function MyCards() {
  const cards = await loadSavedCards();

  return (
    <CustomerShell
      eyebrow="Loyalty card"
      title="Your cards"
      description={
        cards.length > 0 ? <p>Cards saved on this browser.</p> : undefined
      }
    >
      {cards.length > 0 ? (
        <ElevatedCard className="overflow-hidden">
          <ul className="divide-y">
            {cards.map((card) => (
              <li key={card.vendorId}>
                <Link
                  href={`/c?v=${card.vendorId}`}
                  className="flex min-h-11 flex-col gap-1 px-5 py-4 wrap-anywhere hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="font-semibold">{card.shop}</span>
                  <span className="text-sm text-muted-foreground">
                    {card.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </ElevatedCard>
      ) : (
        <EmptyState
          title="This page needs a shop's loyalty link."
          actions={
            <Button asChild className="h-11 rounded-xl font-semibold">
              <Link href="/">Back to home</Link>
            </Button>
          }
        >
          Scan the QR code at the counter again, or open the card link the shop
          sent you.
        </EmptyState>
      )}
    </CustomerShell>
  );
}
