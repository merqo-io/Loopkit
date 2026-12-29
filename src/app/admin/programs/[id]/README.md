# [id]

## Purpose

Admin detail view for a single program — stats, recent activity, and
management controls (activate/deactivate the program, remove a customer's
card).

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`.

## Contents

- `manage.tsx`: `Manage`: `AdminActionDialog` for turning the program off (confirm) or on (runs at once), and one per card for removal (reason plus the card's phone number typed as shown). The dialog says phone numbers are removed from the reason.
- `page.tsx` — `AdminProgramDetailPage`: loads `getProgramDetail(id)`, computes health/stamps issued/rewards redeemed, renders the program header (`@merqo/ui` `BackButton` to the list, `ProgramHealthBadge` chip, a link to the vendor page), stat tiles, then the recent activity feed and the `Manage` panel, side by side from `lg`.

`Badge` comes from `@merqo/ui/primitives`; gold badges use `variant="gold"`.

## Parent

[programs](../README.md)

There is no `loading.tsx`: one would start the response before the page runs, so an unknown program would answer 200.

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

page test pins the page title.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

Dates and times on these pages render through `@merqo/ui`'s `formatDate`/`formatDateTime` (Singapore time).
