# activity

## Purpose

Vendor-facing activity feed at `/dashboard/activity` — a paginated, filterable log of stamps, plays, and redemptions across one or all of a vendor's programs.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`.

## Contents

- `page.tsx` keeps `PageHeader`'s default bottom margin. The parent's `space-y-*` gap is
  a zero-specificity `margin-bottom`, so `mb-0` on the header would cancel it
  and the heading would touch the content below.
- `page.tsx` and `activity-table.tsx` use the shared `PageHeader` (eyebrow "History") and `EmptyState` from `@/components`; `ActivityTable`'s `filtered` prop picks "No matching activity" with a Clear filters link, otherwise "No activity yet." with an Open the Counter link.
- `activity-filters.dom.test.tsx` — jsdom tests for `ActivityFilters`: renders the type/from/to fields and an Apply filters button, shows a Clear filters link and preserves the program id when a filter is active, renders the Program field as one of the card's fields for a multi-program vendor, omits it entirely for a single-program vendor, and keeps the select triggers at the shared size so coarse pointers get 44px.
- `activity-filters.tsx` — `ActivityFilters`, a GET `<form>` with Program/type/from/to controls (`ProgramSwitcher` rendered as this card's first field, styled to match its siblings via `triggerClassName`, hidden for a single-program vendor — then a type select, two date inputs, Apply/Clear) that resubmits the page with query params. The select triggers carry no `h-9` override, so `@merqo/ui`'s 44px coarse-pointer height applies. Previously `ProgramSwitcher` rendered as a separate, differently-styled control (no label, no shared card border/shadow) next to this form; folding it in as a field fixes that visual mismatch.
- `activity-page.dom.test.tsx` — jsdom test asserting `ActivityTable` shows phone/program badge with `showProgram`, hides the Program column when `showProgram` is false, and renders an empty state with zero rows.
- `activity-table.tsx` — `ActivityTable`, renders a table of `VendorActivityRow`s (type icon, phone, optional program badge, formatted date), via `@merqo/ui`'s shared `DataTable` (wrapped in `@merqo/ui`'s `ElevatedCard`), or an empty-state message. A row's icon/color is picked by the local `activityIcon()` helper — a manual `'adjust'`-kind row (see `../customers/[phone]/adjust-stamp-form.tsx`) gets its own amber `Pencil` icon and shows its reason beneath the label, never visually confusable with a real stamp or reward.
- `page.tsx` — `ActivityPage` server component; requires a vendor, redirects to the single program when there's exactly one, paginates `listActivity()` results (25/page) with type/date-range filters, and renders `ActivityFilters` (which now includes the program switcher as its first field) below the page header, then `ActivityTable`. Its root element is `<PageContainer className="space-y-8">` (`full` width), so the page fills the layout `<main>`; a test in `../page-width.test.ts` rejects any `max-w-*` class in page and loading files../layout.tsx` `<main>`now owns the shared`max-w-7xl`width and padding for the whole`/dashboard` tree.

## Server-component note

`DataTable`'s `columns[].cell` and `getRowKey` are functions, so they
cannot be passed from a Server Component into `@merqo/ui` (whose interactive components are client components). They live behind a `"use client"` wrapper
that takes plain rows as props — same pattern as
`src/app/admin/programs/programs-table.tsx`.

## Reuse and ownership

`activity-filters.tsx` uses the local `FormCard` for card chrome and retains its native GET fields and filtering behavior.

- `loading.tsx` — `ActivityLoading`, a static skeleton (`role="status"`, `aria-busy`, sr-only label) mirroring the page layout while the route streams in.

`Badge` comes from `@merqo/ui/primitives`; gold badges use `variant="gold"`.

## Parent

[dashboard](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

Dates and times on these pages render through `@merqo/ui`'s `formatDate`/`formatDateTime` (Singapore time).

- `loading.tsx` uses `ListSkeleton` from `@merqo/ui`.
