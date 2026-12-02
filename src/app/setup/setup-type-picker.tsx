"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@merqo/ui/primitives";
import {
  FAMILIES,
  familyOf,
  type FamilyKey,
} from "@/app/setup/card-type-picker";
import { PLAN_HREF, ProMark } from "@/app/setup/pro-teaser";
import type { SetupFormState } from "@/app/setup/use-setup-form-state";

export const typeLabels = {
  stamp: "Stamp card",
  flame: "Progress card · flame",
  points: "Points card",
  lucky: "Lucky draw card · tap",
  plant: "Progress card · plant",
  cup: "Progress card · cup",
  wheel: "Lucky draw card · spin the wheel",
  scratch: "Lucky draw card · scratch",
} as const;

type PickerController = Pick<
  SetupFormState,
  | "selectedOptionKey"
  | "familyStep"
  | "setFamilyStep"
  | "currentFamilyAndStyle"
  | "pickStyle"
  | "pickFamily"
>;

const tileClass = (active: boolean) =>
  cn(
    "flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors",
    active ? "border-primary bg-primary/10" : "bg-card hover:bg-muted/50",
  );

// Pro families are one collapsed, read-only row: a vendor sees a clear free
// path first, and can read what Pro adds without being able to pick it.
function ProFamiliesTeaser({ locked }: { locked: FamilyKey[] }) {
  return (
    <div className="space-y-2">
      <details className="group rounded-xl border bg-muted/30">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <ProMark />
          Unlock more card types with Pro
        </summary>
        <ul className="space-y-2 border-t p-3">
          {locked.map((key) => {
            const family = familyOf(key);
            return (
              <li
                key={key}
                className="flex flex-col gap-0.5 text-muted-foreground"
              >
                <span className="text-sm font-semibold">{family.label}</span>
                <span className="text-xs">{family.description}</span>
              </li>
            );
          })}
        </ul>
      </details>
      <Link
        href={PLAN_HREF}
        className="inline-block text-xs font-medium text-primary underline"
      >
        See Pro
      </Link>
    </div>
  );
}

export function SetupTypePicker({
  controller,
  isEdit,
  allowedFamilies,
}: {
  controller: PickerController;
  isEdit: boolean;
  allowedFamilies: FamilyKey[];
}) {
  const {
    selectedOptionKey,
    familyStep,
    setFamilyStep,
    currentFamilyAndStyle,
    pickStyle,
    pickFamily,
  } = controller;

  if (isEdit) {
    return (
      <p className="flex h-11 items-center rounded-xl border bg-muted/40 px-3 text-sm font-semibold text-muted-foreground">
        {typeLabels[selectedOptionKey]}
      </p>
    );
  }

  if (familyStep !== "family") {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setFamilyStep("family")}
          className="text-xs font-medium text-primary hover:underline"
        >
          ← Back
        </button>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {familyOf(familyStep).styles.map((style) => (
            <button
              key={style.key}
              type="button"
              aria-label={style.label}
              onClick={() => pickStyle(style.key)}
              className={tileClass(currentFamilyAndStyle.style === style.key)}
            >
              <span className="text-sm font-semibold">{style.label}</span>
              <span className="text-xs text-muted-foreground">
                {style.description}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const allowed = FAMILIES.filter((f) => allowedFamilies.includes(f.key));
  const locked = FAMILIES.filter((f) => !allowedFamilies.includes(f.key)).map(
    (f) => f.key,
  );
  const only = allowed.length === 1 ? allowed[0] : null;

  return (
    <div className="space-y-3">
      {only && only.styles.length === 1 ? (
        <div
          data-testid="selected-card-type"
          className="flex items-start gap-3 rounded-xl border border-primary bg-primary/10 p-3"
        >
          <Check aria-hidden="true" className="mt-0.5 size-4 text-primary" />
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold">{only.label}</span>
            <span className="text-xs text-muted-foreground">
              {only.description}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {allowed.map((family) => (
            <button
              key={family.key}
              type="button"
              aria-label={family.label}
              aria-pressed={currentFamilyAndStyle.family === family.key}
              onClick={() => pickFamily(family.key)}
              className={tileClass(currentFamilyAndStyle.family === family.key)}
            >
              <span className="text-sm font-semibold">{family.label}</span>
              <span className="text-xs text-muted-foreground">
                {family.description}
              </span>
              {family.styles.length > 1 ? (
                <span className="mt-1 text-[0.65rem] font-medium uppercase tracking-wider text-muted-foreground/70">
                  {family.styles.length} styles
                </span>
              ) : null}
            </button>
          ))}
        </div>
      )}
      {locked.length > 0 ? <ProFamiliesTeaser locked={locked} /> : null}
    </div>
  );
}
