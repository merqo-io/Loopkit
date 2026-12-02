"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  STEP_SLUGS,
  clearDraft,
  cancelClearDraftOnArrival,
  clearDraftOnArrival,
  guardStep,
  loadDraft,
  parseStep,
  saveDraft,
  type WizardStep,
} from "@/app/setup/setup-draft";

// The step lives in local state so the wizard works even where the URL does not
// change, and is mirrored to ?step= so refresh and browser Back stay in the wizard.
export function useWizardStep(isCreateFlow: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawStep = searchParams.get("step");
  const [step, onStep] = useState<WizardStep>(() =>
    isCreateFlow ? (parseStep(rawStep) ?? 0) : 0,
  );

  function writeStepToUrl(next: WizardStep, mode: "push" | "replace") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("step", STEP_SLUGS[next]);
    router[mode](`${pathname}?${params.toString()}`);
  }

  return {
    step,
    rawStep,
    onStep,
    setStep(next: WizardStep) {
      onStep(next);
      if (isCreateFlow) writeStepToUrl(next, "push");
    },
    replaceStepInUrl: (next: WizardStep) => writeStepToUrl(next, "replace"),
  };
}

export type DraftSetters<F> = { [K in keyof F]: (value: F[K]) => void };

// Lets the restore loop stay generic while each setter keeps its own type.
function applyFields<F extends Record<string, unknown>>(
  stored: Partial<F>,
  setters: DraftSetters<F>,
) {
  for (const key of Object.keys(setters) as (keyof F)[]) {
    const value = stored[key];
    if (value !== undefined) setters[key](value as F[typeof key]);
  }
}

export function useSetupDraft<F extends Record<string, unknown>>({
  enabled,
  fields,
  setters,
  step,
  rawStep,
  basicsValid,
  pending,
  failed,
  onStep,
  replaceStepInUrl,
}: {
  enabled: boolean;
  fields: F;
  setters: DraftSetters<F>;
  step: WizardStep;
  rawStep: string | null;
  basicsValid: boolean;
  pending: boolean;
  failed: boolean;
  onStep: (step: WizardStep) => void;
  replaceStepInUrl: (step: WizardStep) => void;
}) {
  // Gates draft writes until the stored draft has been applied, otherwise the
  // blank first render would overwrite it.
  const [ready, setReady] = useState(!enabled);
  const submitted = useRef(false);
  const failedRef = useRef(false);
  const pendingRef = useRef(false);
  const seenStep = useRef(rawStep);

  // Restore once after mount: reading storage during render would mismatch the
  // server-rendered markup.
  useEffect(() => {
    if (!enabled) return;
    cancelClearDraftOnArrival();
    const draft = loadDraft();
    const stored = (draft?.fields ?? {}) as Partial<F>;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore of an external (localStorage) snapshot */
    applyFields(stored, setters);
    // A present-but-invalid ?step= means type; a missing one resumes the draft.
    const requested =
      rawStep === null ? (draft?.step ?? 0) : (parseStep(rawStep) ?? 0);
    const storedName = (stored as { name?: unknown }).name;
    const landed = guardStep(
      requested,
      typeof storedName === "string" && storedName.trim().length > 0,
    );
    onStep(landed);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (rawStep !== STEP_SLUGS[landed]) {
      // The URL-follow effect must not treat our own replace as a Back/Forward.
      seenStep.current = STEP_SLUGS[landed];
      replaceStepInUrl(landed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only restore
  }, []);

  // Browser Back/Forward changes ?step=; follow it, keeping Rules gated.
  useEffect(() => {
    if (!enabled || !ready || seenStep.current === rawStep) return;
    seenStep.current = rawStep;
    const next = guardStep(parseStep(rawStep) ?? 0, basicsValid);
    onStep(next);
    if (rawStep !== STEP_SLUGS[next]) replaceStepInUrl(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to URL changes
  }, [rawStep]);

  const fieldsJson = JSON.stringify(fields);
  useEffect(() => {
    if (!enabled || !ready) return;
    saveDraft({ step, fields: JSON.parse(fieldsJson) });
  }, [enabled, ready, step, fieldsJson]);

  // The create action redirects away on success, so completion shows up as the
  // form unmounting (or its pending state ending) after a submit with no error.
  useEffect(() => {
    pendingRef.current = pending;
    failedRef.current = failed;
    if (failed) submitted.current = false;
    if (enabled && submitted.current && !pending && !failed) clearDraft();
  }, [enabled, pending, failed]);
  // Leaving while the action is in flight is either the success redirect or the
  // vendor navigating away; only the landing page tells the two apart.
  useEffect(
    () => () => {
      if (submitted.current && pendingRef.current && !failedRef.current) {
        clearDraftOnArrival();
      }
    },
    [],
  );

  return {
    markSubmitted() {
      submitted.current = true;
    },
  };
}
