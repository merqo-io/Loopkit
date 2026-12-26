# programs

## Purpose

Admin programs list — a table of every vendor's program with health and
activity, linking into the per-program detail route.

## Contents

- `(list)/`: the `/admin/programs` page and its skeleton. The route group keeps the skeleton off `[id]`, so an unknown program answers 404.
- `programs-table.tsx`: `ProgramsTable`, the client wrapper around `DataTable`.
- `[id]/`
- `(list)/page.tsx`: `AdminProgramsPage`: fetches `listProgramsOverview()`, sorts rows by last activity, renders a table (wrapped in `ElevatedCard`, `overflow-x-auto` for mobile) of shop/vendor/customers/stamps/rewards/health/last-activity with links to each program's detail page, via `@merqo/ui`'s shared `DataTable` (the wrapping `ElevatedCard` also now from `@merqo/ui`).

## Connectivity

`[id]/` holds the per-program detail route this list's rows link to; both
share the `health-badge.tsx` and `Stat` helpers from the parent `admin/`
folder.

## Server-component note

`DataTable`'s `columns[].cell` and `getRowKey` are functions, so they
cannot be passed from a Server Component into `@merqo/ui` (whose interactive components are client components). They live behind a `"use client"` wrapper
that takes plain rows as props — same pattern as
`src/app/admin/vendors/vendors-table.tsx`.

## Reuse and ownership

The list page uses `../admin-page-header.tsx`. Program queries, health badges and detail views remain local.

## Parent

[admin](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

Dates and times on these pages render through `@merqo/ui`'s `formatDate`/`formatDateTime` (Singapore time).
