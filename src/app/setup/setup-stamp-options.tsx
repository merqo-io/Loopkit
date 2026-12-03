"use client";

import Link from "next/link";
import {
  Coffee,
  Gift,
  Heart,
  Image as ImageIcon,
  Palette,
  Star,
} from "lucide-react";
import { cn, ToggleGroup, ToggleGroupItem } from "@merqo/ui/primitives";
import { ColorPicker, ProTeaserLine } from "@merqo/ui";
import { Section } from "@/components/section";
import type { StampVisualStyle } from "@/components/stamp-dots";
import { DEFAULT_STAMP_COLOR } from "@/lib/engine/stamp";
import type { SetupFormState } from "@/app/setup/use-setup-form-state";

const STAMP_STYLES: { value: StampVisualStyle; label: string }[] = [
  { value: "dots", label: "Classic dots" },
  { value: "seal", label: "Wax seal" },
  { value: "ink", label: "Ink stamp" },
  { value: "punch", label: "Punch hole" },
  { value: "charm", label: "Charm trail" },
];

// Stamp mark and stamp style live in Rules' "More options": most vendors keep
// the defaults, so they stay out of the way of the required fields.
export function SetupStampOptions({
  controller,
  vendorAvatarUrl,
  allowedStampStyles,
  allowedCustomColor,
}: {
  controller: Pick<
    SetupFormState,
    | "stampMarkMode"
    | "setStampMarkMode"
    | "stampMarkPreset"
    | "setStampMarkPreset"
    | "stampStyle"
    | "setStampStyle"
    | "stampColor"
    | "setStampColor"
  >;
  vendorAvatarUrl: string | null;
  allowedStampStyles: StampVisualStyle[];
  allowedCustomColor: boolean;
}) {
  const {
    stampMarkMode,
    setStampMarkMode,
    stampMarkPreset,
    setStampMarkPreset,
    stampStyle,
    setStampStyle,
    stampColor,
    setStampColor,
  } = controller;
  const freeStyles = STAMP_STYLES.filter(
    (s) => s.value === "dots" || allowedStampStyles.includes(s.value),
  );
  const hasLockedStyles = freeStyles.length < STAMP_STYLES.length;

  return (
    <>
      <Section
        icon={<ImageIcon className="size-4" />}
        eyebrow="Optional"
        title="Stamp mark"
        description="What appears on each stamp instead of a plain dot."
      >
        <ToggleGroup
          type="single"
          variant="outline"
          value={stampMarkMode}
          onValueChange={(v) =>
            v && setStampMarkMode(v as "dot" | "preset" | "photo")
          }
          className="w-full flex-wrap justify-start"
        >
          <ToggleGroupItem value="dot" className="flex-1">
            Plain dot
          </ToggleGroupItem>
          <ToggleGroupItem value="preset" className="flex-1">
            Preset icon
          </ToggleGroupItem>
          <ToggleGroupItem
            value="photo"
            className="flex-1"
            disabled={!vendorAvatarUrl}
          >
            My photo
          </ToggleGroupItem>
        </ToggleGroup>
        {stampMarkMode === "photo" && !vendorAvatarUrl && (
          <p className="text-xs text-muted-foreground">
            Add a profile photo first, from your{" "}
            <Link href="/dashboard/profile" className="underline">
              profile page
            </Link>
            .
          </p>
        )}
        {stampMarkMode === "preset" && (
          <div className="flex gap-2">
            {(
              [
                ["gift", Gift],
                ["coffee", Coffee],
                ["star", Star],
                ["heart", Heart],
              ] as const
            ).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStampMarkPreset(key)}
                aria-label={key}
                className={cn(
                  "flex size-11 items-center justify-center rounded-xl border transition-colors",
                  stampMarkPreset === key
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-card text-muted-foreground hover:bg-muted/50",
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        )}
        <input type="hidden" name="stamp_mark_mode" value={stampMarkMode} />
        {stampMarkMode === "preset" && (
          <input
            type="hidden"
            name="stamp_mark_preset"
            value={stampMarkPreset}
          />
        )}
      </Section>

      <Section
        icon={<Palette className="size-4" />}
        title="Stamp style"
        description="What each stamp looks like, and its accent color."
      >
        {freeStyles.length > 1 && (
          <ToggleGroup
            type="single"
            variant="outline"
            value={stampStyle}
            onValueChange={(v) => v && setStampStyle(v as StampVisualStyle)}
            className="flex-wrap justify-start"
          >
            {freeStyles.map((s) => (
              <ToggleGroupItem key={s.value} value={s.value}>
                {s.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
        {hasLockedStyles && (
          <ProTeaserLine href="/dashboard/plan" LinkComponent={Link}>
            More stamp looks with Pro
          </ProTeaserLine>
        )}
        <div className="flex items-center gap-2">
          <ColorPicker
            label="Stamp color"
            value={stampColor ?? DEFAULT_STAMP_COLOR}
            onChange={setStampColor}
            disabled={!allowedCustomColor}
          />
          <span className="text-xs text-muted-foreground">
            Accent color, the reward stamp always stays gold.
          </span>
        </div>
        {!allowedCustomColor && (
          <ProTeaserLine href="/dashboard/plan" LinkComponent={Link}>
            Pick your own stamp color with Pro
          </ProTeaserLine>
        )}
        <input type="hidden" name="stamp_style" value={stampStyle} />
        <input type="hidden" name="stamp_color" value={stampColor ?? ""} />
      </Section>
    </>
  );
}
