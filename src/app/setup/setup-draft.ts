// A vendor on a phone is often interrupted mid-wizard, so the create flow keeps
// its fields in localStorage. Every access is guarded: private mode and
// disabled storage must degrade to "no draft", never break the form.
export const DRAFT_KEY = "loopkit:setup-draft:v1";

export const STEP_SLUGS = ["type", "basics", "rules"] as const;
export type WizardStep = 0 | 1 | 2;

export type SetupDraft = {
  step: WizardStep;
  fields: Record<string, unknown>;
};

export function parseStep(raw: string | null | undefined): WizardStep | null {
  const index = STEP_SLUGS.findIndex((slug) => slug === raw);
  return index === -1 ? null : (index as WizardStep);
}

// Rules needs a card name, so a deep link or stale draft without one lands on Basics.
export function guardStep(step: WizardStep, basicsValid: boolean): WizardStep {
  return step === 2 && !basicsValid ? 1 : step;
}

export function loadDraft(): SetupDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { step, fields } = parsed as Partial<SetupDraft>;
    if (typeof fields !== "object" || fields === null) return null;
    const safeStep = step === 1 || step === 2 ? step : 0;
    return { step: safeStep, fields };
  } catch {
    return null;
  }
}

export function saveDraft(draft: SetupDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or unavailable: the wizard still works, just without a draft.
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
