# customers/[phone]

## Purpose

Day-2 ops gap fix: a vendor's only correction tool used to be "Regenerate
card" — a full reset to zero that also invalidates the customer's QR. This
route is one customer's detail view: every card they hold across the
vendor's own programs, a targeted manual stamp adjustment with a required
reason, and their full activity history in one place.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`.

## Contents

- `page.tsx` keeps `PageHeader`'s default bottom margin. The parent's `space-y-*` gap is
  a zero-specificity `margin-bottom`, so `mb-0` on the header would cancel it
  and the heading would touch the content below.
- The `page.tsx` header is the shared `PageHeader` (eyebrow "Customer").
- `page.tsx` — `CustomerDetailPage`: resolves the `[phone]` route param
  (URL-decoded, then re-validated through `normalizePhone` — `notFound()`
  on anything malformed), loads `getCustomerDetail` (`@/lib/customers`) and
  the customer's own activity via `listActivity`'s new `phone` filter
  (`@/lib/activity`). Renders one card per program the customer holds
  (name, type badge, stamp/reward counts) with `AdjustStampForm` shown only
  for `type === "stamp"` programs — Growth/Points/Chance cards use the
  separate jsonb `state` engine and have no adjustment tool yet. `notFound()`
  when the customer has neither a name on file nor any card. Each card uses
  `@merqo/ui`'s `ElevatedCard`.
- `customer-detail-page.dom.test.tsx` — jsdom test asserting the name/phone
  fallback, that `AdjustStampForm` only renders for stamp-type cards, and
  the two `notFound()` paths (invalid phone param, unknown customer).
- `adjust-stamp-form.tsx` — `AdjustStampForm({programId, phone})`: collapsed
  behind an "Adjust stamps" trigger; opened, it's a `±` delta + required
  reason form calling `adjustStampAction` (`@/app/dashboard/stamp-actions`), via
  `loopkit.adjust_stamp` (`supabase/migrations/0042_loopkit_adjust_stamp.sql`).
  Clamped at 0, never creates a card, logged as its own `stamp_events.kind`
  ('adjust') distinct from a real stamp — surfaced in the activity feed with
  its reason and a `Pencil` icon instead of the stamp/reward icons. Stays
  free-tier, not Pro-gated — the founder's own call: Pro-gating belongs on
  customization features (logos, card designs — still unbuilt), not on
  fixing a mistake.
- `adjust-stamp-form.dom.test.tsx` — jsdom test covering the
  collapsed/expanded states, the submitted `FormData` shape, and the
  success/error toast paths.

- `marketing-consent-panel.tsx`: `MarketingConsentPanel({phone, status})`:
  shows Opted in, Withdrawn or Never asked for offers by message, with the date (latest
  `loopkit.marketing_consents` row, via `getMarketingConsentStatus`). When
  opted in, a confirmed "Record opt-out" button records a withdrawal the
  customer asked for in person. A vendor can never record an opt-in.
- `actions.ts`: `withdrawMarketingConsentAction`: validates the phone and
  calls `vendor_withdraw_marketing_consent` under the vendor session
  (migration `0061`).
- `marketing-consent-panel.dom.test.tsx`, `actions.test.ts`: status copy,
  confirm flow, success/error toasts, phone validation and error mapping.
- `loading.tsx` — `CustomerDetailLoading`, a static skeleton (`role="status"`, `aria-busy`, sr-only label) mirroring the page layout while the route streams in; page and skeleton share the `full` `PageContainer` width.

Server Actions here return `ActionResult` from `@merqo/ui/kit-api`. `useAsyncAction` comes from `@merqo/ui`; call sites pass `(fn: () => Promise<void>) => fn()` as the action. `Badge` comes from `@merqo/ui/primitives`; gold badges use `variant="gold"`.

## Parent

[customers](../README.md)

The phone form field is length-checked by Zod before `normalizePhone`.

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

Dates and times on these pages render through `@merqo/ui`'s `formatDate`/`formatDateTime` (Singapore time).

- `loading.tsx` uses `ListSkeleton` from `@merqo/ui`.
