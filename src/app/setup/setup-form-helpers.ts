import {
  saveProgramAction,
  changeTypeAction,
  prepProgramAction,
} from "@/app/setup/actions";
import type { Program, ProgramType } from "@/lib/program";
import {
  fallbackStyle,
  type FamilyKey,
  type StyleKey,
} from "@/app/setup/card-type-picker";
import type { StampVisualStyle } from "@/components/stamp-dots";
import type { SetupFormProps } from "@/app/setup/use-setup-form-state";

export type TypeOptionValue =
  | "stamp"
  | "flame"
  | "points"
  | "lucky"
  | "plant"
  | "cup"
  | "wheel"
  | "scratch";

export function selectSetupAction(
  replacingId: string | null,
  prepping: boolean,
) {
  if (replacingId) return changeTypeAction;
  return prepping ? prepProgramAction : saveProgramAction;
}
export function initialProgramType(program: Program | null): ProgramType {
  const type = program?.type;
  if (
    type === "lucky" ||
    type === "plant" ||
    type === "wheel" ||
    type === "scratch"
  )
    return type;
  return "stamp";
}
export function optionKey(type: ProgramType, variant: string): TypeOptionValue {
  if (type === "stamp" && variant === "flame") return "flame";
  if (type === "stamp" && variant === "points") return "points";
  if (type === "plant" && variant === "cup") return "cup";
  return type;
}
export function programGoal(
  type: ProgramType,
  visitsToBloom: number,
  pityCeiling: number | undefined,
  stampsRequired: number,
) {
  if (type === "plant") return visitsToBloom;
  if (type === "lucky" || type === "wheel" || type === "scratch")
    return pityCeiling ?? 10;
  return stampsRequired;
}
export function defaultStampGoal(style: StyleKey) {
  if (style === "points") return 500;
  return style === "flame" ? 5 : 10;
}

// A form rendered without plan props behaves as a free vendor.
export function withFreeEntitlements(props: SetupFormProps): {
  prepping: boolean;
  allowedFamilies: FamilyKey[];
  allowedStampStyles: StampVisualStyle[];
  allowedCustomColor: boolean;
} {
  return {
    prepping: props.prepping ?? false,
    allowedFamilies: props.allowedFamilies ?? ["stamp"],
    allowedStampStyles: props.allowedStampStyles ?? ["dots"],
    allowedCustomColor: props.allowedCustomColor ?? false,
  };
}

// The first thing in the form that the plan does not include, so the caller
// can correct one field per render. Never applied when editing an existing card.
export function entitlementFix(input: {
  isEdit: boolean;
  family: FamilyKey;
  stampStyle: StampVisualStyle;
  stampColor: string | undefined;
  allowedFamilies: FamilyKey[];
  allowedStampStyles: StampVisualStyle[];
  allowedCustomColor: boolean;
}):
  | { kind: "family"; style: StyleKey }
  | { kind: "stampStyle" }
  | { kind: "color" }
  | null {
  if (input.isEdit) return null;
  if (!input.allowedFamilies.includes(input.family)) {
    return { kind: "family", style: fallbackStyle(input.allowedFamilies) };
  }
  if (
    input.stampStyle !== "dots" &&
    !input.allowedStampStyles.includes(input.stampStyle)
  ) {
    return { kind: "stampStyle" };
  }
  if (input.stampColor !== undefined && !input.allowedCustomColor) {
    return { kind: "color" };
  }
  return null;
}
