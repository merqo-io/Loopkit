# admin

## Purpose

merqo-team internal admin console — the gated layout, shared nav, and shared
figure/badge helpers used by the overview, programs, and vendors screens.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`; `src/components/ui/` holds no local primitives.

## Contents

- `admin-page-header.tsx` — `AdminPageHeader`: the admin pages' title row, a thin wrapper over the `@merqo/ui` `PageHeader` (eyebrow "Internal").
- `actions.ts`: the staff Server Actions `setProgramActive` and `removeCard`, both run through `runAdminAction` (`@/lib/admin-runner`), which checks access, enforces the capability's risk rules from `@/lib/admin-manifest` and writes `admin_audit`. Phone numbers in a removal reason are replaced (`redactPhones`, `@/lib/phone`) before anything is stored. Card removal needs a reason, and the card is not deleted unless the `started` audit row is written. Removal cascades to every row that references the card, including its QKit earn events (`0077`).
- `actions.test.ts`: the write, audit rows and revalidation, a non-admin rejected before any service client is created, invalid input, a missing row, a DB error, a missing reason, a failed audit write and phone numbers masked in the reason.
- `contract.test.ts`: `checkAdminContract` from `@merqo/ui/testing`, expecting no gaps.
- `activity/`: `AdminActivityLogPage`, the audit log (see its README).
- `admin-frame.tsx`: `AdminFrame` client wrapper: feeds `usePathname()` and `next/link` to `@merqo/ui`'s `AdminShell`, with `ADMIN_TABS` built from the manifest (Overview, Vendors, Programs, Activity).
- `health-badge.tsx` — `ProgramHealthBadge`: `ProgramHealth` rendered through `@merqo/ui`'s `StatusBadge`, shared by the programs list and the program detail header.
- `layout.tsx` — `AdminLayout`: gates every `/admin` route with `requireAdmin()`, passes the wordmark and a form for `signOutAction` (`@/app/actions/auth`) to `AdminFrame`, which renders the header and tabs.
- `loading-skeleton.tsx`: `AdminLoadingShell`, shared by the admin `loading.tsx` files: `aria-busy`, an sr-only "Loading" status, header and one card. The header keeps `PageHeader`'s bottom margin, so the content below it starts at the same gap as on the loaded page. Its width is `@merqo/ui`'s `ADMIN_MAIN`.
- `(overview)/`: the `/admin` page and its skeleton. The route group keeps that skeleton off the other routes, so a missing program answers 404 instead of streaming with 200.
- `(overview)/page.tsx`: `AdminOverviewPage`, the shared `AdminOverview` template: quiet programs that need a look (with their shop), platform totals, a cross-shop activity table and program counts by health.
- `programs/`
- `vendors/`

## Connectivity

`programs/`, `vendors/`, and `activity/` are the admin sections linked from
`admin-frame.tsx`'s tab bar; all render inside `layout.tsx`'s gated shell.
`programs/`'s and `vendors/`'s page/detail components pull shared pieces from
this folder — `StatCard` from `@merqo/ui` for figure tiles, `health-badge.tsx` for health
badges, and `actions.ts` for the Server Actions their client components call
(`Manage` in `programs/[id]`). `activity/` reads the audit trail those same
actions write. The lint rule `merqoAdminAccess` holds every page, layout and
Server Action here to checking access first.

## Reuse and ownership

`admin-page-header.tsx` supplies the common title and description chrome across admin list pages. Figure tiles are `@merqo/ui` `StatCard` with `reverse` and a mono tabular value. Admin pages other than the shared templates use `ADMIN_MAIN` from `@merqo/ui`, the width they share with the `AdminShell` header and tabs, and empty lists use `@merqo/ui` `EmptyState`.

Server Actions here return `ActionResult` from `@merqo/ui/kit-api`. `Badge` comes from `@merqo/ui/primitives`; gold badges use `Badge variant="gold"`.

## Parent

[app](../README.md)

Admin writes patch only the intended owned profile fields and preserve unrelated shared merqo profile data. Authorization checks precede service-role mutations.

Every page and action is gated by `requireAdmin()`, which needs `aal2`; a password-only session is redirected to `/mfa`. Service-client imports carry an eslint-disable reason.

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

Dates and times on these pages render through `@merqo/ui`'s `formatDate`/`formatDateTime` (Singapore time).

- `loading-skeleton.tsx` composes `@merqo/ui`'s `StatTileSkeleton` and `DataTableSkeleton` under `LoadingHeader`; each `StatTileSkeleton` keeps a `skeleton-tile` wrapper for tests.
