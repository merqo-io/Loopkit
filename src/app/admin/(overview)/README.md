# (overview)

## Purpose

The `/admin` landing page. The route group adds no URL segment.

## Contents

- `page.tsx`: `AdminOverviewPage`, filling `@merqo/ui`'s `AdminOverview`. Program stats and recent activity load apart, and each shows an error when it fails, never a zero. The key numbers, attention list and health counts all come from `listProgramStats`, which reads no emails.
- `overview-model.ts`: maps loaded rows to the page's parts. Needs attention lists switched-on programs whose health is quiet, each named with its shop (at most `ATTENTION_LIMIT`, then one row counting the rest). Health counts cover switched-on programs, so Quiet equals that total, and switched-off programs have their own row. Every figure counts current cards only, since removing a card deletes its events.
- `activity-table.tsx`: the recent activity table, a client component because its cells are functions.
- `overview-model.test.ts`: the mapping rules.
- `loading.tsx`: `AdminOverviewSkeleton`. It sits in this group so it does not wrap the other admin routes, which would turn their `notFound()` into a 200.
- `admin-overview-page.dom.test.tsx`: page test.

## Parent

[admin](../README.md)
