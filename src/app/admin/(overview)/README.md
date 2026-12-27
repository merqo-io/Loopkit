# (overview)

## Purpose

The `/admin` landing page. The route group adds no URL segment.

## Contents

- `page.tsx`: `AdminOverviewPage`, filling `@merqo/ui`'s `AdminOverview`. Each of its three loads fails on its own and shows an error, never a zero.
- `overview-model.ts`: maps loaded rows to the page's parts. Needs attention lists switched-on programs whose health is quiet (at most `ATTENTION_LIMIT`, then one row counting the rest); health counts cover every program, matching the Programs list.
- `activity-table.tsx`: the recent activity table, a client component because its cells are functions.
- `overview-model.test.ts`: the mapping rules.
- `loading.tsx`: `AdminOverviewSkeleton`. It sits in this group so it does not wrap the other admin routes, which would turn their `notFound()` into a 200.
- `admin-overview-page.dom.test.tsx`: page test.

## Parent

[admin](../README.md)
