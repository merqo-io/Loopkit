import { ElevatedCard, formatDateTime } from "@merqo/ui";
import type { CardVisit } from "../types";

export function RecentVisits({ visits }: { visits: CardVisit[] }) {
  if (visits.length === 0) return null;
  return (
    <ElevatedCard className="space-y-2 rounded-2xl p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Recent visits
      </h2>
      <ul className="divide-y">
        {visits.map((visit) => (
          <li
            key={visit.id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm"
          >
            <span className="min-w-0 break-words">
              {visit.label}
              {visit.programName && (
                <span className="block text-xs text-muted-foreground">
                  {visit.programName}
                </span>
              )}
            </span>
            <time
              dateTime={visit.createdAt}
              className="text-xs text-muted-foreground"
            >
              {formatDateTime(visit.createdAt)}
            </time>
          </li>
        ))}
      </ul>
    </ElevatedCard>
  );
}
