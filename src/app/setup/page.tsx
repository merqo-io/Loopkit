import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  isPro,
  canCreateProgram,
  canPrepProgram,
  getEntitlement,
} from "@/lib/program";
import { activateProgramAction } from "@/app/setup/actions";
import { loadSetupContext } from "@/app/setup/setup-context";
import { SetupShell } from "@/app/setup/setup-shell";
import { legacySetupPath } from "@/app/setup/setup-view";
import { ElevatedCard } from "@merqo/ui";
import { Badge } from "@merqo/ui/primitives";

export const metadata: Metadata = { title: "Programs" };

const typeLabel: Record<string, string> = {
  stamp: "Stamp card",
  lucky: "Lucky Tap",
  plant: "Sprout",
  wheel: "Spin the Wheel",
  scratch: "Scratch Card",
};

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const legacy = legacySetupPath(await searchParams);
  if (legacy) redirect(legacy);

  const { vendorName, programs } = await loadSetupContext();
  // A vendor with no program yet goes straight to creating their first one.
  if (programs.length === 0) redirect("/setup/new");

  const pro = await isPro();
  const entitlement = getEntitlement(pro);
  const canPrep = canPrepProgram(
    entitlement,
    programs.filter((p) => p.replaced_by === null).length,
  );
  const activePrograms = programs.filter((p) => p.active);
  const canCreate = canCreateProgram(entitlement, activePrograms.length);

  // A plain <form action> can only pass the form's formData through a
  // single-argument function, but activateProgramAction shares the
  // (prevState, formData) shape used by every other action here so it plugs
  // into useActionState identically to its siblings. This shim bridges the
  // two.
  async function activate(formData: FormData) {
    "use server";
    await activateProgramAction({}, formData);
  }

  return (
    <SetupShell
      vendorName={vendorName}
      title="Programs"
      description="Manage your loyalty programs."
    >
      <ElevatedCard>
        <div className="px-7 py-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Your programs
            </h2>
            {canCreate ? (
              <Link
                href="/setup/new"
                className="text-sm font-medium text-primary hover:underline"
              >
                + New program
              </Link>
            ) : null}
          </div>
          <ul className="mt-4 divide-y">
            {programs.map((program) => (
              <li
                key={program.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{program.name}</p>
                    <Badge
                      variant={program.active ? "success" : "muted"}
                      className="shrink-0 uppercase tracking-wider"
                    >
                      {program.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {typeLabel[program.type] ?? program.type}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                  <Link
                    href={`/setup/${program.id}/edit`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Edit
                  </Link>
                  {program.active && (
                    <Link
                      href={`/setup/${program.id}/migrate`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Change type
                    </Link>
                  )}
                  {program.active && !pro && canPrep && (
                    <Link
                      href={`/setup/${program.id}/prep`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Prep replacement
                    </Link>
                  )}
                  {!program.active && program.replaced_by === null && (
                    <form action={activate}>
                      <input type="hidden" name="id" value={program.id} />
                      <button
                        type="submit"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Activate
                      </button>
                    </form>
                  )}
                  {program.active && pro && activePrograms.length > 1 && (
                    <Link
                      href={`/setup/${program.id}/schedule`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Schedule retirement
                    </Link>
                  )}
                  <Link
                    href={`/dashboard?p=${program.id}`}
                    className="text-primary hover:underline"
                  >
                    Manage
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          {canCreate ? null : (
            <div className="mt-4 border-t pt-4">
              <p className="text-sm font-medium">More programs with Pro</p>
              <p className="text-sm text-muted-foreground">
                Run several loyalty programs at once, one for each product or
                promotion.
              </p>
              <Link
                href="/dashboard/plan"
                className="text-sm font-medium text-primary hover:underline"
              >
                See Pro
              </Link>
            </div>
          )}
        </div>
      </ElevatedCard>
    </SetupShell>
  );
}
