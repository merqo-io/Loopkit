"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Input, Label, Switch } from "@merqo/ui/primitives";

import { Section } from "@/components/section";
import { EditImpactDialog } from "@/app/setup/edit-impact-dialog";
import { StickyActionBar } from "@/app/setup/sticky-action-bar";
import {
  FORM_LABEL_CLASS,
  FormError,
  InfoTooltip,
  MoneyInput,
} from "@merqo/ui";

import { ChevronDown, SlidersHorizontal } from "lucide-react";

import type { SetupFormState, SetupFormProps } from "./use-setup-form-state";
const labelClass = FORM_LABEL_CLASS;

export function SetupRulesFields({
  controller,
  program,
  isEdit,
  replacingId,
  prepping,
  advanced,
}: {
  controller: Pick<
    SetupFormState,
    | "state"
    | "pending"
    | "type"
    | "headStart"
    | "setHeadStart"
    | "headStartPercent"
    | "setHeadStartPercent"
    | "carryOverStamps"
    | "setCarryOverStamps"
    | "showCarryOverOption"
    | "birthdayBonusEnabled"
    | "setBirthdayBonusEnabled"
    | "isCreateFlow"
    | "setStep"
    | "editImpactLines"
  >;
  /** Rendered at the top of the "More options" disclosure. */
  advanced?: ReactNode;
} & Pick<SetupFormProps, "program" | "isEdit" | "replacingId" | "prepping">) {
  const {
    state,
    pending,
    type,
    carryOverStamps,
    setCarryOverStamps,
    showCarryOverOption,
    birthdayBonusEnabled,
    setBirthdayBonusEnabled,
    isCreateFlow,
    setStep,
    editImpactLines,
  } = controller;
  // MoneyInput is controlled in cents; its text value (a dollar string such
  // as "1.20") still posts under the same `reward_cost_dollars` field name.
  const [rewardCostCents, setRewardCostCents] = useState<number | undefined>(
    program?.reward_cost_cents ?? undefined,
  );
  const detailsRef = useRef<HTMLDetailsElement>(null);

  // `invalid` does not bubble, so listen in the capture phase; a closed
  // <details> would otherwise hide the field the browser is about to focus.
  useEffect(() => {
    const el = detailsRef.current;
    if (!el) return;
    const open = () => {
      el.open = true;
    };
    el.addEventListener("invalid", open, true);
    return () => el.removeEventListener("invalid", open, true);
  }, []);

  const submitLabel = creationLabel(replacingId, prepping);
  const submit = isEdit ? (
    <EditImpactDialog
      impactLines={editImpactLines}
      pending={pending}
      label="Save changes"
    />
  ) : (
    <Button type="submit" disabled={pending}>
      {submitLabel}
    </Button>
  );

  return (
    <Section
      icon={<SlidersHorizontal className="size-4" />}
      eyebrow="How it works"
      title="Rules"
      description={
        isCreateFlow
          ? "The defaults work for most shops. Open More options to change them."
          : "Head start, expiry and the other optional settings."
      }
    >
      {/* Native <details> keeps closed inputs mounted, so the uncontrolled
          expiry fields still submit. */}
      <details
        ref={detailsRef}
        open={!isCreateFlow}
        className="group rounded-xl border"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          More options (you can change these later)
          <ChevronDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="space-y-4 border-t p-3">
          {advanced}

          <HeadStartFields controller={controller} />

          {isEdit && type === "stamp" && (
            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3">
              <Switch
                id="birthday_bonus_enabled_checkbox"
                checked={birthdayBonusEnabled}
                onCheckedChange={setBirthdayBonusEnabled}
                className="mt-0.5"
              />
              <label
                htmlFor="birthday_bonus_enabled_checkbox"
                className="text-sm"
              >
                <span className="font-medium">
                  Give a bonus stamp on a customer&apos;s birthday
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Customers can add their birthday on their card page. One extra
                  stamp is granted the next time they visit on or after it, once
                  per year.
                </span>
              </label>
              <input
                type="hidden"
                name="birthday_bonus_enabled"
                value={birthdayBonusEnabled ? "true" : "false"}
              />
            </div>
          )}

          {showCarryOverOption && (
            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3">
              <Switch
                id="carry_over_stamps_checkbox"
                checked={carryOverStamps}
                onCheckedChange={setCarryOverStamps}
                className="mt-0.5"
              />
              <label htmlFor="carry_over_stamps_checkbox" className="text-sm">
                <span className="font-medium">
                  Keep customers&apos; stamps on the new card
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Off: everyone starts the new card from zero.
                </span>
              </label>
              <input
                type="hidden"
                name="carry_over_stamps"
                value={carryOverStamps ? "true" : "false"}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="expiry_days" className={labelClass}>
              Card runs out after (days)
            </Label>
            <Input
              id="expiry_days"
              name="expiry_days"
              type="number"
              min={1}
              max={3650}
              placeholder="Never runs out"
              aria-describedby="expiry_days_hint"
              defaultValue={program?.expiry_days ?? ""}
            />
            <p id="expiry_days_hint" className="text-xs text-muted-foreground">
              Counted from the day a customer joins. When it runs out they start
              a fresh card from zero. Leave blank to never run out.
            </p>
          </div>

          {(type === "stamp" || type === "plant") && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="reward_expiry_days" className={labelClass}>
                  Reward expires after (days, optional)
                </Label>
                <InfoTooltip
                  ariaLabel="How reward expiry differs from card expiry"
                  trigger="tap"
                  content={
                    <>Counted from the day the customer earns the reward.</>
                  }
                />
              </div>
              <Input
                id="reward_expiry_days"
                name="reward_expiry_days"
                type="number"
                min={1}
                max={3650}
                placeholder="Never expires"
                aria-describedby="reward_expiry_days_hint"
                defaultValue={isEdit ? (program?.reward_expiry_days ?? "") : 90}
              />
              <p
                id="reward_expiry_days_hint"
                className="text-xs text-muted-foreground"
              >
                Pre-filled to 90 days. Clear the box if you want earned rewards
                to never expire.
              </p>
            </div>
          )}

          {isEdit && type === "stamp" && (
            <div className="space-y-2">
              <Label htmlFor="reward_cost_dollars" className={labelClass}>
                What one reward costs you (SGD, optional)
              </Label>
              <MoneyInput
                id="reward_cost_dollars"
                name="reward_cost_dollars"
                placeholder="1.20"
                aria-describedby="reward_cost_hint"
                cents={rewardCostCents}
                onCommit={setRewardCostCents}
              />
              <p
                id="reward_cost_hint"
                className="text-xs text-muted-foreground"
              >
                Only you see this, on your dashboard.
              </p>
            </div>
          )}
        </div>
      </details>

      <FormError id="rules-error" message={state.error} />

      {isCreateFlow ? (
        <StickyActionBar>
          <Button type="button" variant="ghost" onClick={() => setStep(1)}>
            ← Back
          </Button>
          {submit}
        </StickyActionBar>
      ) : (
        submit
      )}
    </Section>
  );
}

function HeadStartFields({
  controller,
}: {
  controller: Pick<
    SetupFormState,
    | "type"
    | "headStart"
    | "setHeadStart"
    | "headStartPercent"
    | "setHeadStartPercent"
  >;
}) {
  const {
    type,
    headStart,
    setHeadStart,
    headStartPercent,
    setHeadStartPercent,
  } = controller;
  if (type !== "stamp" && type !== "plant") return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3">
      <Switch
        id="head_start_checkbox"
        checked={headStart}
        onCheckedChange={setHeadStart}
        aria-describedby="head_start_hint"
        className="mt-0.5"
      />
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-1.5">
          <label htmlFor="head_start_checkbox" className="text-sm font-medium">
            {type === "plant"
              ? "Start new customers part-way"
              : "Give new customers free stamps to start"}
          </label>
          <InfoTooltip
            ariaLabel="Why give a head start?"
            trigger="tap"
            content={
              <>
                New signups start with a small amount of free progress toward
                their first reward, shown to measurably increase completion.
              </>
            }
          />
        </div>
        <p id="head_start_hint" className="text-xs text-muted-foreground">
          e.g. 2 of 10 already stamped, so they come back sooner. Only for
          customers who join from now on.
        </p>
        {headStart && (
          <div className="flex items-center gap-2">
            <Label
              htmlFor="head_start_percent"
              className="text-xs font-semibold text-muted-foreground"
            >
              Head start (% of the card)
            </Label>
            <Input
              id="head_start_percent"
              type="number"
              min={5}
              max={50}
              value={headStartPercent}
              onChange={(e) => setHeadStartPercent(Number(e.target.value))}
              aria-describedby="head_start_percent_unit"
              className="min-h-11 w-24 font-mono"
            />
            <span
              id="head_start_percent_unit"
              className="text-xs text-muted-foreground"
            >
              %
            </span>
          </div>
        )}
      </div>
      <input
        type="hidden"
        name="head_start"
        value={headStart ? "true" : "false"}
      />
      {headStart && (
        <input
          type="hidden"
          name="head_start_percent"
          value={headStartPercent}
        />
      )}
    </div>
  );
}

function creationLabel(
  replacingId: SetupFormProps["replacingId"],
  prepping: SetupFormProps["prepping"],
) {
  if (replacingId) {
    return "Change type";
  }
  return prepping ? "Save as draft" : "Create card";
}
