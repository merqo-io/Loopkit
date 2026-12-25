# plan

## Purpose

Vendor billing/plan page at `/dashboard/plan`, shows Free vs. Pro feature comparison, program-performance stats and a pointer to the merqo account, where the plan is changed.

## Contents

- `page.tsx` keeps `PageHeader`'s default bottom margin. The parent's `space-y-*` gap is
  a zero-specificity `margin-bottom`, so `mb-0` on the header would cancel it
  and the heading would touch the content below.
- `page.tsx`: `PlanPage` server component; requires a vendor, shows current tier badge (text from a local `TIER_LABEL` map, since `@merqo/ui`'s `tierLabel` is client-only), an optional program-performance blurb (repeat-visit rate, rewards total, `@merqo/ui`'s `ElevatedCard`-wrapped), a plan note with no price ("change plan from your merqo account", `ElevatedCard`-wrapped), and the shared `@merqo/ui` `PricingLadder` rendered from merqo's catalog. Its root element is `<PageContainer width="form" className="space-y-7">`, deliberately narrower than the `../layout.tsx` `<main>`'s shared `max-w-7xl` (this single-column billing summary genuinely reads better constrained), so it uses the shared `form` width of `PageContainer` inside that container rather than stretching full-width. The catalog comes from `fetchPlanCatalog(merqoBaseUrl(), init)` (merqo `/api/plans`, fetched server-side in parallel with the other reads, sending `Authorization: Bearer ${MERQO_CUSTOMER_SECRET}` when that env var is set and no header otherwise); the page never stores prices. It renders `<PricingLadder highlight="qkit" notice="Try Pro free for 30 days. Free stays free." showEventPass={false} />`; the `notice` prop is needed because `@merqo/ui` 0.64.x and later no longer show the pilot notice by default, and when the fetch returns `null` it shows a muted "Prices are unavailable right now" line instead.
- `loading.tsx` — `PlanLoading`, a static skeleton (`role="status"`, `aria-busy`, sr-only label) mirroring the page layout while the route streams in.
- `plan-page.dom.test.tsx`: renders `PlanPage` with a stubbed catalog fetch. The shared `PricingLadder` shows the "Try Pro free for 30 days. Free stays free." notice passed via its `notice` prop above the plans, and the test asserts it renders. It also asserts the bearer header is sent to the catalog fetch when the secret is set and omitted when it is not.

`Badge` comes from `@merqo/ui/primitives`; gold badges use `variant="gold"`. The merqo base URL comes from `merqoBaseUrl` in `@merqo/ui/kit-api`.

## Parent

[dashboard](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

- `page.tsx` renders its title row with `PageHeader`; `loading.tsx` uses `ListSkeleton`.

The "merqo account" line is a link built from `merqoBaseUrl()`, and the pricing ladder highlights the paid slug.
