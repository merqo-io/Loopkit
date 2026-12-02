// Families group existing database types without introducing a new type.

export type FamilyKey = "stamp" | "growth" | "points" | "chance";

export type StyleKey =
  "dots" | "flame" | "points" | "plant" | "cup" | "wheel" | "scratch" | "lucky";

type StyleOption = {
  key: StyleKey;
  label: string;
  description: string;
};

export type Family = {
  key: FamilyKey;
  label: string;
  description: string;
  styles: StyleOption[];
};

export const FAMILIES: Family[] = [
  {
    key: "stamp",
    label: "Stamp card",
    description: "Customers collect stamps for a free item",
    styles: [
      {
        key: "dots",
        label: "Stamp card",
        description: "Customers collect stamps for a free item",
      },
    ],
  },
  {
    key: "growth",
    label: "Progress card",
    description: "A picture fills up each visit: flame, plant or cup",
    styles: [
      {
        key: "flame",
        label: "Progress card · flame",
        description: "Build a flame with every visit",
      },
      {
        key: "plant",
        label: "Progress card · plant",
        description: "Grow a plant with every visit",
      },
      {
        key: "cup",
        label: "Progress card · cup",
        description: "Fill a cup with every visit",
      },
    ],
  },
  {
    key: "points",
    label: "Points card",
    description: "Customers earn points and swap them for rewards",
    styles: [
      {
        key: "points",
        label: "Points card",
        description: "Earn a set number of points every visit",
      },
    ],
  },
  {
    key: "chance",
    label: "Lucky draw card",
    description: "A chance at a prize on every visit",
    styles: [
      {
        key: "wheel",
        label: "Lucky draw card · spin the wheel",
        description: "Spin for a prize on every visit",
      },
      {
        key: "scratch",
        label: "Lucky draw card · scratch",
        description: "Scratch for a prize on every visit",
      },
      {
        key: "lucky",
        label: "Lucky draw card · tap",
        description: "A chance to win on every visit",
      },
    ],
  },
];

export function familyOf(key: FamilyKey): Family {
  const family = FAMILIES.find((f) => f.key === key);
  if (!family) throw new Error(`Unknown family: ${key}`);
  return family;
}

// A saved draft or an older program can name a family the vendor no longer
// has; the first allowed family's first style is the safe landing spot.
export function fallbackStyle(allowedFamilies: FamilyKey[]): StyleKey {
  const family =
    FAMILIES.find((f) => allowedFamilies.includes(f.key)) ?? FAMILIES[0];
  return family.styles[0].key;
}

export function isSingleStyleFamily(key: FamilyKey): boolean {
  return familyOf(key).styles.length === 1;
}

// Which family + style a saved type/variant pair belongs to — drives the
// picker's active-tile highlight in both steps.
export function resolveFamilyAndStyle(
  type: string,
  variant: string | undefined,
): { family: FamilyKey; style: StyleKey } {
  if (type === "stamp") {
    if (variant === "flame") return { family: "growth", style: "flame" };
    if (variant === "points") return { family: "points", style: "points" };
    return { family: "stamp", style: "dots" };
  }
  if (type === "plant") {
    if (variant === "cup") return { family: "growth", style: "cup" };
    return { family: "growth", style: "plant" };
  }
  if (type === "wheel") return { family: "chance", style: "wheel" };
  if (type === "scratch") return { family: "chance", style: "scratch" };
  return { family: "chance", style: "lucky" };
}

const STYLE_TO_TYPE_VARIANT: Record<
  StyleKey,
  {
    type: "stamp" | "plant" | "wheel" | "scratch" | "lucky";
    variant?: "dots" | "flame" | "points" | "plant" | "cup";
  }
> = {
  dots: { type: "stamp", variant: "dots" },
  flame: { type: "stamp", variant: "flame" },
  points: { type: "stamp", variant: "points" },
  plant: { type: "plant", variant: "plant" },
  cup: { type: "plant", variant: "cup" },
  wheel: { type: "wheel" },
  scratch: { type: "scratch" },
  lucky: { type: "lucky" },
};

// The inverse of resolveFamilyAndStyle — picking a style resolves to the
// type/variant pair saved to the database. wheel/scratch/lucky never had a
// variant column value, so their entries omit it.
export function styleToTypeAndVariant(style: StyleKey): {
  type: "stamp" | "plant" | "wheel" | "scratch" | "lucky";
  variant?: "dots" | "flame" | "points" | "plant" | "cup";
} {
  return STYLE_TO_TYPE_VARIANT[style];
}
