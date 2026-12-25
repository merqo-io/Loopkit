# stats

## Purpose

Vendor stats page at `/dashboard/stats` — enrollment, retention, and visit metrics either merged across all programs or scoped to one via `?p=`, plus a 30-day visits bar chart.

## Contents

- `page.tsx` keeps `PageHeader`'s default bottom margin. The parent's `space-y-*` gap is
  a zero-specificity `margin-bottom`, so `mb-0` on the header would cancel it
  and the heading would touch the content below.
- `page.tsx` — `StatsPage` server component; requires a vendor, redirects to the single program when there's exactly one, renders `ProgramSwitcher` below the page header, then nine stat tiles in three groups (Customers, Visits, Rewards: total customers, active, not seen in 30 days, visits, "Came back", days between visits, rewards redeemed, rewards claimed, rewards expired unclaimed) with day-over-day deltas and a shared `VisitsChart`, sourced from `getVendorStats`/`getProgramStats` plus the separately-sourced `countExpiredVouchers`. Each tile's own `Tile` helper wraps `@merqo/ui`'s shared `StatTile` (label/value/delta content, value-above-label via its `reverse` prop) in `@merqo/ui`'s `ElevatedCard` shell. Both return branches' root element is `<PageContainer className="space-y-8">` (`full` width), so the page fills the layout `<main>`; `../page-width.test.ts` rejects any `max-w-*` class in page and loading files../layout.tsx` `<main>`now owns the shared`max-w-7xl`width and padding for the whole`/dashboard`tree. The vendor-wide branch also renders a "By mechanic" card from`getVendorMechanicBreakdown` (`@/lib/stats`), shown only when the vendor runs 2+ distinct mechanics — a single-mechanic shop already sees those numbers in the tiles above.
- `stats-page.dom.test.tsx` — jsdom tests for `StatsPage`: renders vendor-wide stat tiles (including "Came back" and "Rewards expired unclaimed") and the visits chart with no program selected, renders program-scoped tiles when `?p=` is set, shows the empty state at zero enrolled customers, and shows/hides the "By mechanic" card based on how many mechanics `getVendorMechanicBreakdown` returns.
- `visits-chart.tsx` — `VisitsChart({ data })`: the 30-day visits bar chart, extracted so both of `page.tsx`'s branches (all programs / single program) share one implementation instead of ~110 duplicated lines; renders a `border-t border-border` baseline under the bars and `text-[0.625rem]` first/last date labels (via `formatShortDate`) beneath it, since the per-bar `title` tooltip alone is invisible on touch — the primary device per PRODUCT.md.

## Reuse and ownership

`visits-chart.tsx` delegates the 30-day visual to `../visits-bars.tsx`, retaining raw date titles and local axis spacing.

- `loading.tsx` — `StatsLoading`, a static skeleton (`role="status"`, `aria-busy`, sr-only label) mirroring the page layout while the route streams in.

## Parent

[dashboard](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

- `loading.tsx` uses `StatTileSkeleton` from `@merqo/ui`.
