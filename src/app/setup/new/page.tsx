import type { Metadata } from "next";
import Link from "next/link";
import { canCreateProgram, getEntitlement, isPro } from "@/lib/program";
import { ElevatedCard } from "@merqo/ui";
import { Button } from "@merqo/ui/primitives";
import { SetupForm } from "@/app/setup/setup-form";
import { loadSetupContext } from "@/app/setup/setup-context";
import { SetupShell } from "@/app/setup/setup-shell";
import { resolveNewView, type NewView } from "@/app/setup/setup-view";

export const metadata: Metadata = { title: "New program" };

function newProgramCopy(firstRun: boolean, view: NewView) {
  if (firstRun) {
    return {
      title: "Set up your loyalty card",
      description: "Set up your loyalty card in a minute.",
    };
  }
  if (view === "create") {
    return {
      title: "Create a program",
      description: "Pick a card type and set how customers earn their reward.",
    };
  }
  return {
    title: "Add a program",
    description: "Your plan includes one program.",
  };
}

export default async function NewProgramPage() {
  const { vendorName, vendorAvatarUrl, programs } = await loadSetupContext();
  const entitlement = getEntitlement(await isPro());
  const canCreate = canCreateProgram(
    entitlement,
    programs.filter((p) => p.active).length,
  );
  const view = resolveNewView(canCreate);
  const copy = newProgramCopy(programs.length === 0, view);

  return (
    <SetupShell
      vendorName={vendorName}
      title={copy.title}
      description={copy.description}
    >
      {programs.length > 0 ? (
        <div className="mb-6 text-center">
          <Link
            href="/setup"
            className="text-sm font-medium text-primary hover:underline"
          >
            Manage your programs
          </Link>
        </div>
      ) : null}

      {view === "create" ? (
        <SetupForm
          program={null}
          isEdit={false}
          replacingId={null}
          replacingType={null}
          vendorAvatarUrl={vendorAvatarUrl}
          allowedFamilies={entitlement.allowedFamilies}
          allowedStampStyles={entitlement.allowedStampStyles}
          allowedCustomColor={entitlement.customColor}
        />
      ) : (
        <ElevatedCard>
          <div className="px-7 py-8">
            <h2 className="font-display text-lg font-semibold tracking-tight">
              One program on your plan
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              You already have your one program. Running more than one comes
              with Pro.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Button asChild>
                <Link href="/setup">Back to your cards</Link>
              </Button>
              <Link
                href="/dashboard/plan"
                className="text-sm font-medium text-primary hover:underline"
              >
                See Pro
              </Link>
            </div>
          </div>
        </ElevatedCard>
      )}
    </SetupShell>
  );
}
