import { describe, it, expect } from "vitest";
import { fallbackStyle } from "@/app/setup/card-type-picker";
import {
  entitlementFix,
  withFreeEntitlements,
} from "@/app/setup/setup-form-helpers";

const free = {
  isEdit: false,
  family: "stamp" as const,
  stampStyle: "dots" as const,
  stampColor: undefined,
  allowedFamilies: ["stamp" as const],
  allowedStampStyles: ["dots" as const],
  allowedCustomColor: false,
};

describe("entitlementFix", () => {
  it("returns null when everything is allowed", () => {
    expect(entitlementFix(free)).toBeNull();
  });

  it("falls back to the first allowed family's first style", () => {
    expect(entitlementFix({ ...free, family: "growth" })).toEqual({
      kind: "family",
      style: "dots",
    });
  });

  it("resets a locked stamp style, then a locked colour", () => {
    expect(entitlementFix({ ...free, stampStyle: "seal" })).toEqual({
      kind: "stampStyle",
    });
    expect(entitlementFix({ ...free, stampColor: "#ff0000" })).toEqual({
      kind: "color",
    });
  });

  it("keeps an allowed style and colour", () => {
    expect(
      entitlementFix({
        ...free,
        stampStyle: "seal",
        stampColor: "#ff0000",
        allowedStampStyles: ["dots", "seal"],
        allowedCustomColor: true,
      }),
    ).toBeNull();
  });

  it("never corrects an existing card being edited", () => {
    expect(
      entitlementFix({ ...free, isEdit: true, family: "chance" }),
    ).toBeNull();
  });
});

describe("withFreeEntitlements", () => {
  it("defaults a form without plan props to the free plan", () => {
    expect(
      withFreeEntitlements({
        program: null,
        isEdit: false,
        replacingId: null,
        replacingType: null,
      }),
    ).toEqual({
      prepping: false,
      allowedFamilies: ["stamp"],
      allowedStampStyles: ["dots"],
      allowedCustomColor: false,
    });
  });
});

describe("fallbackStyle", () => {
  it("picks the first style of the first allowed family", () => {
    expect(fallbackStyle(["chance", "points"])).toBe("points");
    expect(fallbackStyle([])).toBe("dots");
  });
});
