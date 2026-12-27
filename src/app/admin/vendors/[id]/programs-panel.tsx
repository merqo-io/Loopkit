import Link from "next/link";
import { ElevatedCard } from "@merqo/ui";
import { Badge } from "@merqo/ui/primitives";
import { ProgramHealthBadge } from "@/app/admin/health-badge";
import type { VendorProgram } from "@/lib/admin-vendors";

/** The vendor's programs; each whole row is the link, so it is easy to tap. */
export function ProgramsPanel({ programs }: { programs: VendorProgram[] }) {
  return (
    <ElevatedCard className="overflow-hidden">
      <ul className="divide-y">
        {programs.map((program) => (
          <li key={program.id}>
            <Link
              href={`/admin/programs/${program.id}`}
              className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-3 text-sm hover:bg-muted"
            >
              <span className="min-w-0 font-medium wrap-anywhere">
                {program.name}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant={program.active ? "default" : "outline"}>
                  {program.active ? "On" : "Off"}
                </Badge>
                <ProgramHealthBadge health={program.health} />
                <span className="text-muted-foreground tabular-nums">
                  {program.customerCount} customer
                  {program.customerCount === 1 ? "" : "s"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ElevatedCard>
  );
}
