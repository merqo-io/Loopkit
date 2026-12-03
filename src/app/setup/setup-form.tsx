"use client";
import type { SetupFormProps } from "./use-setup-form-state";
import { SetupRulesFields } from "./setup-rules-fields";
import { SetupPointsFields } from "./setup-points-fields";
import { SetupBasicsFields } from "./setup-basics-fields";
import { SetupTypePicker } from "./setup-type-picker";
import { SetupStampOptions } from "./setup-stamp-options";

import { useState } from "react";
import { StickyActionBar } from "@/app/setup/sticky-action-bar";
import { useSetupFormState } from "./use-setup-form-state";

import { Button, cn, ToggleGroup, ToggleGroupItem } from "@merqo/ui/primitives";

import { PreviewCard } from "@/app/setup/preview-card";
import { Section } from "@/components/section";

import { Tag, Ticket } from "lucide-react";
import type { ScratchCoverStyle } from "@/lib/program-config";

export function SetupForm({
  program,
  isEdit,
  replacingId,
  replacingType,
  prepping = false,
  vendorAvatarUrl = null,
  cardCount = 0,
  allowedFamilies = ["stamp"],
  allowedStampStyles = ["dots"],
  allowedCustomColor = false,
}: SetupFormProps) {
  const controller = useSetupFormState({
    program,
    isEdit,
    replacingId,
    replacingType,
    prepping,
    vendorAvatarUrl,
    cardCount,
    allowedFamilies,
    allowedStampStyles,
    allowedCustomColor,
  });
  const {
    formAction,
    type,
    variant,
    name,
    rewardText,
    scratchCoverStyle,
    setScratchCoverStyle,
    isCreateFlow,
    step,
    setStep,
    goToRules,
    basicsHint,
    markSubmitted,
    basicsValid,
    stepLabels,
    previewProgress,
    celebrating,
    revealing,
    lastChanceResult,
  } = controller;

  const [previewOpen, setPreviewOpen] = useState(false);

  const preview = (
    <PreviewCard
      progress={previewProgress}
      name={name}
      rewardText={rewardText}
      celebrating={celebrating}
      revealing={revealing}
      lastChanceResult={lastChanceResult}
      vendorAvatarUrl={vendorAvatarUrl}
    />
  );

  const mobilePreview = (
    <div className="space-y-1 lg:hidden">
      {previewOpen ? (
        preview
      ) : (
        <PreviewCard
          compact
          progress={previewProgress}
          name={name}
          rewardText={rewardText}
          vendorAvatarUrl={vendorAvatarUrl}
        />
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-expanded={previewOpen}
        onClick={() => setPreviewOpen((open) => !open)}
      >
        {previewOpen ? "Hide full preview" : "Show full preview"}
      </Button>
    </div>
  );

  return (
    <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <form
        action={formAction}
        onSubmit={markSubmitted}
        className={cn(
          "space-y-6",
          // Reserve room for the pinned action bar plus the home-indicator
          // inset so the last field can scroll fully above it; focus and
          // scrollIntoView also stop short of it.
          isCreateFlow &&
            "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0 [&_input]:scroll-mb-28 [&_select]:scroll-mb-28 [&_textarea]:scroll-mb-28 lg:[&_input]:scroll-mb-0",
        )}
      >
        {program ? <input type="hidden" name="id" value={program.id} /> : null}
        {replacingId ? (
          <input type="hidden" name="replacing" value={replacingId} />
        ) : null}
        <input type="hidden" name="type" value={type} />
        {type === "stamp" || type === "plant" ? (
          <input type="hidden" name="variant" value={variant} />
        ) : null}

        {isCreateFlow && mobilePreview}

        {isCreateFlow && (
          <ol className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            {stepLabels.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">→</span>}
                <span
                  aria-current={i === step ? "step" : undefined}
                  className={cn(
                    "rounded-full px-2.5 py-1",
                    i === step
                      ? "bg-primary/10 text-primary"
                      : i < step
                        ? "text-foreground"
                        : "",
                  )}
                >
                  {i + 1}. {label}
                </span>
              </li>
            ))}
          </ol>
        )}

        <div hidden={isCreateFlow && step !== 0}>
          <Section
            icon={<Tag className="size-4" />}
            eyebrow="Every card needs this"
            title="Choose a card type"
            description={
              isEdit
                ? "Pick a family, then a style."
                : "Pick a card type. You can fine-tune the look later."
            }
          >
            <SetupTypePicker
              controller={controller}
              isEdit={isEdit}
              allowedFamilies={allowedFamilies}
            />
            {!isCreateFlow && <div className="lg:hidden">{preview}</div>}
          </Section>
          {isCreateFlow && (
            <StickyActionBar className="justify-end">
              <Button type="button" onClick={() => setStep(1)}>
                Next: Basics
              </Button>
            </StickyActionBar>
          )}
        </div>

        <div hidden={isCreateFlow && step !== 1}>
          <SetupBasicsFields controller={controller} />
          {isCreateFlow && (
            <StickyActionBar>
              <Button type="button" variant="ghost" onClick={() => setStep(0)}>
                ← Back
              </Button>
              {!basicsValid ? (
                <p
                  id="basics-hint"
                  role="status"
                  className={cn(
                    "text-xs font-medium",
                    basicsHint ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  Add a card name to continue.
                </p>
              ) : null}
              <Button
                type="button"
                aria-describedby={!basicsValid ? "basics-hint" : undefined}
                onClick={goToRules}
              >
                Next: Rules
              </Button>
            </StickyActionBar>
          )}
        </div>

        <div hidden={isCreateFlow && step !== 2}>
          {type === "stamp" && variant === "points" && (
            <SetupPointsFields controller={controller} />
          )}

          {type === "scratch" && (
            <Section
              icon={<Ticket className="size-4" />}
              title="Scratch cover"
              description="What the customer scratches through to reveal their prize."
            >
              <ToggleGroup
                type="single"
                variant="outline"
                value={scratchCoverStyle}
                onValueChange={(v) =>
                  v && setScratchCoverStyle(v as ScratchCoverStyle)
                }
                className="justify-start"
              >
                <ToggleGroupItem value="foil">Gold foil</ToggleGroupItem>
                <ToggleGroupItem value="wax">Sealing wax</ToggleGroupItem>
                <ToggleGroupItem value="ticket">Ticket stub</ToggleGroupItem>
              </ToggleGroup>
              <input
                type="hidden"
                name="scratch_cover_style"
                value={scratchCoverStyle}
              />
            </Section>
          )}

          <SetupRulesFields
            controller={controller}
            program={program}
            isEdit={isEdit}
            replacingId={replacingId}
            prepping={prepping}
            advanced={
              type === "stamp" && variant === "dots" ? (
                <SetupStampOptions
                  controller={controller}
                  vendorAvatarUrl={vendorAvatarUrl}
                  allowedStampStyles={allowedStampStyles}
                  allowedCustomColor={allowedCustomColor}
                />
              ) : undefined
            }
          />
        </div>
      </form>

      <div className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
        {preview}
      </div>
    </div>
  );
}
