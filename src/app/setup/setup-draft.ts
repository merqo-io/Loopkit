import { z } from "zod";
import {
  pointsCatalogItemInputSchema,
  segmentInputSchema,
} from "@/lib/program-config";

// A vendor on a phone is often interrupted mid-wizard, so the create flow keeps
// its fields in localStorage. Every access is guarded: private mode and
// disabled storage must degrade to "no draft", never break the form.
export const DRAFT_KEY = "loopkit:setup-draft:v1";

export const STEP_SLUGS = ["type", "basics", "rules"] as const;
export type WizardStep = 0 | 1 | 2;

// Every field is typed: a draft written by an older build, or edited by hand,
// must fail validation instead of reaching the form state.
const draftFieldsSchema = z.object({
  type: z.enum(["stamp", "lucky", "plant", "wheel", "scratch"]),
  variant: z.enum(["dots", "flame", "points", "plant", "cup"]),
  name: z.string(),
  rewardText: z.string(),
  stampsRequired: z.number(),
  pointsPerVisit: z.number(),
  stampMarkMode: z.enum(["dot", "preset", "photo"]),
  stampMarkPreset: z.enum(["gift", "coffee", "star", "heart"]),
  visitsToBloom: z.number(),
  winPercent: z.number(),
  pityCeiling: z.number().optional(),
  scratchCoverStyle: z.enum(["foil", "wax", "ticket"]),
  stampStyle: z.enum(["dots", "seal", "ink", "punch", "charm"]),
  stampColor: z.string().optional(),
  pointsRedemptionMode: z.enum(["catalog", "offset"]),
  pointsCatalog: z.array(pointsCatalogItemInputSchema),
  offsetRatePoints: z.number(),
  offsetRateDollars: z.number(),
  segments: z.array(segmentInputSchema),
  headStart: z.boolean(),
  headStartPercent: z.number(),
  birthdayBonusEnabled: z.boolean(),
});

const draftSchema = z.object({
  step: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  fields: draftFieldsSchema.partial(),
});

export type SetupDraft = z.infer<typeof draftSchema>;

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
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    clearDraft();
    return null;
  } catch {
    clearDraft();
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

// The create action redirects on success, so the draft is only spent once the
// browser actually lands on the new card; a failed or abandoned submit keeps it.
const SUCCESS_LANDING = /^\/(dashboard$|setup\/[^/]+\/edit$)/;
const ARRIVAL_POLL_MS = 250;
const ARRIVAL_GIVE_UP_MS = 15_000;

let arrivalTimer: ReturnType<typeof setInterval> | null = null;

// A returning wizard mounts with its own draft, which a stale poll must not wipe.
export function cancelClearDraftOnArrival(): void {
  if (arrivalTimer !== null) clearInterval(arrivalTimer);
  arrivalTimer = null;
}

export function clearDraftOnArrival(): void {
  cancelClearDraftOnArrival();
  const startedAt = Date.now();
  arrivalTimer = setInterval(() => {
    const { pathname, search } = window.location;
    const landed =
      SUCCESS_LANDING.test(pathname) &&
      (pathname !== "/dashboard" || search.includes("p="));
    if (landed) clearDraft();
    if (landed || Date.now() - startedAt > ARRIVAL_GIVE_UP_MS) {
      cancelClearDraftOnArrival();
    }
  }, ARRIVAL_POLL_MS);
}
