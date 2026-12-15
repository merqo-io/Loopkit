import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { findPageWidthViolations } from "@merqo/ui";

const DASHBOARD_DIR = __dirname;

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    return entry.name === "page.tsx" || entry.name === "loading.tsx"
      ? [path]
      : [];
  });
}

// Redirect-only routes render nothing, so they have no width to hold.
const REDIRECT_ONLY = new Set(["referrals/page.tsx", "settings/page.tsx"]);

const files = routeFiles(DASHBOARD_DIR).map((path) => ({
  rel: relative(DASHBOARD_DIR, path).replaceAll("\\", "/"),
  source: readFileSync(path, "utf8"),
}));

describe("dashboard page widths", () => {
  it("finds the dashboard route files", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((f) => [f.rel, f.source] as const))(
    "%s sets no max-w-* class of its own",
    (_rel, source) => {
      expect(findPageWidthViolations(source)).toEqual([]);
    },
  );

  it.each(
    files
      .filter((f) => !REDIRECT_ONLY.has(f.rel))
      .map((f) => [f.rel, f.source] as const),
  )("%s is wrapped in PageContainer", (_rel, source) => {
    expect(source).toMatch(/<PageContainer\b/);
  });

  it("gives every page a loading skeleton at the same width tier", () => {
    const widthOf = (source: string) =>
      /<PageContainer\s+width="form"/.test(source) ? "form" : "full";
    const bySegment = new Map(files.map((f) => [f.rel, f.source]));
    for (const f of files.filter((f) => f.rel.endsWith("page.tsx"))) {
      if (REDIRECT_ONLY.has(f.rel)) continue;
      const loading = bySegment.get(f.rel.replace("page.tsx", "loading.tsx"));
      expect(loading, `${f.rel} needs a sibling loading.tsx`).toBeDefined();
      expect(widthOf(loading ?? ""), f.rel).toBe(widthOf(f.source));
    }
  });
});
