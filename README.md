# LoopKit

Day keys, short dates and dollars-to-cents conversion come from `@merqo/ui` (`sgDayKey`, `formatShortDate`, `dollarsToCents`), not local helpers.

Sign-in (`/login`) and the password reset page (`/reset-password`) wrap `@merqo/ui`'s shared `LoginForm` and `ResetPasswordForm`; the Terms and Privacy pages render the shared `LegalPage` directly. The Stamp QR dialog rotates its code with `usePolling`, and the QKit voucher code uses `CopyButton`. Text a vendor reads is never below `text-xs`. See `src/features/auth/components/README.md` and `CHANGELOG.md`.

The visits trend, Counter last-program memory, "Serve a customer" button and retired-card notice read and write browser storage and media queries through `@merqo/ui`'s `readStored`/`writeStored`/`useMediaQuery` (see `src/features/card-check/components/README.md`). The account menu's Text size is a Preferences submenu from `@merqo/ui` v0.68.0. Text outside SVG is sized in rem so that setting scales it; SVG text (wheel, scratch card) uses viewBox units and scales with its SVG. The setup Basics step and the schedule-retirement form use `@merqo/ui`'s `FORM_LABEL_CLASS` and `FormError` (see `src/app/setup/README.md`, `CHANGELOG.md`). The `/setup/new` wizard is mobile-first: a compact preview on every step, a sticky action bar, a localStorage draft and a `?step=` URL so an interrupted setup resumes (see `src/app/setup/README.md`, `e2e/README.md`). The Rules step keeps its optional controls in a "More options" `<details>` disclosure (see `CHANGELOG.md` 0.9.1).

Shared UI is pinned to audited commit `b48136fc29f34b599e921db156d8c9d6f0f30a67` (v0.92.1). The lockfile and exact build allowlist select this same source, including image lifecycle cleanup, malformed storage-URL handling and bounded money inputs.

During a festival run the vendor dashboard and the sign-in page carry `@merqo/ui`'s festive decorations (see `src/app/dashboard/README.md`); customer pages, admin pages, the counter screen and print stay plain.

`DESIGN.md` records LoopKit's own public-page design values and links the shared rules, including the stamp card's current edge.

Digital stamp-card loyalty for SG small vendors. A merqo kit — owns the
`loopkit` schema in the shared merqo Supabase project, reports metrics to
merqo over HTTP. Browser-tab title is "LoopKit | Loyalty cards", and
pages with their own title use a `title.template` of "LoopKit | %s" (every dashboard and admin page now sets one; UI copy has no emoji, em dashes or error contractions, and the shop QR is called the "join code"). Display font is Fraunces
(`src/app/layout.tsx`), the shared family face every merqo kit now uses —
see `docs/business/2026-08-13-typography-family-standard.md` in the
workspace root for why. The landing page is a hero with one switchable stamp card, a three-step scroll journey (`#how`), three FAQ rows and a closing call; its nav shows a Dashboard link and an account menu (labelled with the shared stall name) with Sign out when signed in; its
footer matches QKit's exactly (compact single-row wordmark, "a merqo kit" tagline, "© 2026 merqo" copyright,
sign-in link, no CTA band above it) and its `BackToTop` button matches
the cross-kit landing-page parity pass. The landing hero's "In build" badge and waitlist CTA are pinned by
`src/components/landing/hero.test.tsx`. The landing `StampCard` has no shadow, only its border and `rounded-lg` corners, and carries a visible "Sample" label, per the shared public page rules. The hero kicker reads "LoopKit · stamp cards for hawkers and small shops", and the header and hero buttons are at least 44px high for phone taps, and the header Sign in link is at least 44x44. The hero has no entrance animation and the body has no gradient wash. In production, the Supabase auth
cookie is scoped to
`.merqo.io` (`NEXT_PUBLIC_AUTH_COOKIE_DOMAIN`, `src/lib/supabase/`), so
signing in on one merqo kit signs you in on the rest. `/login` now offers
only Google OAuth and email/password (a weak password on signup or reset now names the rule it failed, and a tap hint lists the requirements), matching every sibling kit — a
name+phone anonymous-session onboarding option unique to LoopKit was
removed (`src/features/auth/README.md`). `admin_audit`'s
coverage now extends past `/admin` (merqo's own `/api/merqo/vendor-provision`
write is recorded too, attributed via a `merqo_system` sentinel), it's now
readable via the `/admin/activity` tab (`@merqo/ui`'s shared `AdminActivityPage`,
see `src/app/admin/activity/README.md`). Staff writes run through one shared
runner that enforces each action's risk rules (`src/lib/admin-manifest.ts`).
`/admin/vendors` is `@merqo/ui`'s shared vendor list, and each vendor has a
read-only page at `/admin/vendors/[id]`; the programs table renders through the
shared `DataTable`. Removing a card also deletes its history, including its QKit
earn events (`0077`). Admin loading skeletons keep the same gap below the page
title as the loaded pages. Phone numbers typed into a card-removal reason are removed
before it is stored. The audit table
is append-only at
the grant level (`service_role` can no longer `UPDATE`/`DELETE` it, only
`SELECT`/`INSERT`) — see `docs/DATA-MODEL.md` for the retention policy. `GET /api/merqo/vendor-activity`
gives merqo's cross-kit vendor detail view real per-vendor loyalty activity
(programs, cards, stamps/rewards in the last 30 days) instead of nothing —
see `src/app/api/merqo/vendor-activity/README.md`. `GET /api/merqo/vendor-metrics`
gives merqo's vendor dashboard the vendor's own visits and rewards in the last 7
days and cards issued (`src/app/api/merqo/vendor-metrics/README.md`). No per-IP rate
limiting on public actions (never provisioned in production, so it was a
fail-open no-op) — `supabase/config.toml` matches the local-dev CLI
config the other 4 merqo kits already share. The dashboard's onboarding
tour (`src/components/dashboard-tour.tsx`) stamps its "seen" state as
soon as it auto-runs rather than when it finishes, via a `keepalive` POST
to `src/app/api/tour-seen/` rather than a Server Action. That client-fired
stamp is still fire-and-forget, so a fast page refresh can complete before
it lands — `src/app/dashboard/layout.tsx` now also calls
`src/lib/tour-prefs.ts`'s `stampTourSeen` directly, synchronously, as part
of its own server render, closing that race for good. The tour's first-step
"example card" progress text renders the real `stampStrategy.progress()`
output instead of a hand-copied string, so it can't drift from what the
engine actually computes — see
`../docs/superpowers/specs/2026-08-25-tour-example-badge-drift-fix-design.md`
in the workspace root. Migrated onto
the shared `@merqo/ui` component package (pinned at v0.76.0, commit `1f2df33`, in `package.json`; email links land on `/auth/confirm`, see `src/app/auth/README.md`): the
dashboard nav/account dropdown, `useAsyncAction`, `InfoTooltip`,
`ImageUploader`, `DashboardTour`, the landing page's
sticky header (`LandingNav`, via `src/components/landing/nav.tsx`), and
the profile page's two-column layout, `BackButton`, `ElevatedCard`,
`SOCIAL_LINK_FIELDS`/`SocialLinksFields`, `qrSvg`, and the landing `Footer`
(as of v0.29.1, 2026-09-16 — each confirmed duplicated across 2+ sibling
kits before promoting) all now delegate to `@merqo/ui`'s versions — see
`docs/FILE-LAYOUT.md` and this README's Data model section below for
what's still LoopKit-local (the upload adapter, step/action wiring, and
the activity-page `PaginationNav`, deliberately left local — see
`CHANGELOG.md`). Bumped `@merqo/ui` to v0.30.0 (2026-09-16):
`/legal/terms` now renders only LoopKit's own Annex schedule
(`<LegalPage doc="terms" kit="loopkit" />`), not every sibling kit's —
previously every kit's `/legal/terms` page showed the full multi-kit annex
since none passed kit context (the `/legal/terms`, `/legal/privacy` and `/legal/accept` pages now render `@merqo/ui`'s shared `LegalPage` and `AcceptTermsPage`); `legal/accept/actions.ts`'s recorded
`doc_sha256` hashes that same scoped content. `DashboardNav`'s wrapper
(`src/app/dashboard/dashboard-nav.tsx`) passes `LinkComponent={Link}`
(v0.10.0+) so the package renders `next/link`'s `Link` instead of a
plain `<a>` for its nav links and the `AccountMenu` it composes
internally (LoopKit has no standalone `AccountMenu` usage) — dashboard
nav clicks are client-side transitions again, not full-page reloads.
That `LinkComponent={Link}` is safe only because the wrapper is itself a
`"use client"` file: every `@merqo/ui` component ships as a Client
Component, so a **Server** Component may pass it only serializable props
— never a function, and never a component reference. Both forms crash at
render with `Functions cannot be passed directly to Client Components`,
and because the crash happens at request time on a dynamic route,
`next build` does not catch it. The seven Server-Component `BackButton`
call sites therefore drop the optional prop and let its own plain-`<a>`
fallback render, and `DataTable`'s `cell`/`getRowKey` function props live
in `"use client"` wrappers (`dashboard/activity/activity-table.tsx`,
`admin/programs/programs-table.tsx`). The full incident writeup lives in
QKit at `docs/meta/2026-09-18-social-links-backbutton-rsc-crash-aar.md`,
and `../merqo-ui/docs/usage-matrix.md` records which kit uses which
export.
The account dropdown also renders a "Switch products" submenu
(`@merqo/ui` v0.13.0's `switchKits` prop, resolved via v0.14.0's
`getSwitchKits("loopkit")` helper against its centralized `KIT_FAMILY`
registry rather than a locally hardcoded list) pointing at the other three
live merqo kits (QKit, PayKit, StockKit) — no live API call and no
per-vendor filtering, since SSO already signs a vendor in on every kit and
each kit's own dashboard handles a signed-in vendor without that kit's
vendor row gracefully. Bumped to v0.14.1: `KIT_FAMILY` had pointed each
kit at its `-sg.vercel.app` deployment host, a different domain from the
shared-session cookie's `.merqo.io` scope, bouncing a switching vendor
into a login loop — now points at each kit's real `<kit>.merqo.io` domain.
Every `/dashboard` page now shares one canonical `max-w-7xl` content
container set at the layout level (`src/app/dashboard/layout.tsx`,
matching QKit's `dashboard/layout.tsx` pattern) instead of each page
picking its own width — a page whose content genuinely reads better
narrower (profile, counter, plan, settings) still nests its own
narrower wrapper `<div>` inside that shared container. LoopKit no longer
runs its own Telegram bot for reward-redemption vendor alerts — that
retired Phase A infrastructure (deep-link QR, own webhook/tables) has
been replaced by a call to merqo's own shared bot (Phase A2); see "Data
model" below. Bumped `@merqo/ui` to v0.16.0: `/dashboard/plan`'s Free/Pro
feature comparison grid now renders through the package's shared
`PlanComparisonTable` (matching QKit's own migration onto the same
component) instead of a local `FEATURES`-rendering grid + local `Cell`
helper — see `src/app/dashboard/plan/README.md`. Bumped `@merqo/ui` to
v0.18.0 for its built-in, always-rendered `AccountMenu` Light/Dark/System
theme control (`next-themes`' `useTheme()`); `src/app/globals.css` moved
its dark-mode tokens from pure `@media (prefers-color-scheme: dark)` CSS
to a `@custom-variant dark` + `.dark`-class approach, and
`src/app/layout.tsx` now wraps `<Providers>` in `next-themes`'
`ThemeProvider` (`attribute="class"`, `defaultTheme="system"`) so that
control actually works — OS-auto behavior is unchanged, this only adds a
manual override. Bumped `@merqo/ui` to v0.19.0: the theme control now sits
behind a collapsed "Theme · {current}" submenu (matching the existing
"Switch products"/"Get help" pattern) instead of three always-expanded
radio options. Bumped again to v0.20.0: the vendor stats page's tile now
wraps `@merqo/ui`'s new shared `StatTile`/`DeltaPill` content instead of a
fully local implementation, no visible change. Cup, Plant/Sprout, and
Flame Club's progress visuals were redesigned as hand-drawn SVG art with
real stage-to-stage growth transitions, replacing the earlier flat-shape/
icon-cluster placeholders (`src/components/README.md`), plus two
fast-follow rounds fixing Plant's leaf positioning/Flame's icon size, then
Flame's grow direction, Plant's idle sway, Cup/Flame's on-screen scale, a
mislabeled cup stage, and Plant/Cup's missing progress counter, plus a fix
for the dashboard onboarding tour re-triggering on every load for any
vendor who'd never visited `/profile` (`src/lib/README.md`). The tour's
Customers step now also states explicitly that scanning the shop QR
only joins a customer to a program, it doesn't add a stamp by itself. The setup server action's program-limit error now uses the same wording as the new-program page.
See `CHANGELOG.md`
for the latest changes, including deduplication of the
shared bearer-auth and merqo-RPC-call helpers, the addition of
templateCentral 5.13.0's comment-hygiene enforcement layer, and a fix
restoring card/background contrast (both modes) after the Sealing Wax
rebrand had accidentally collapsed them to the same color, plus follow-up
passes that widened both deltas further. Flame/Sprout/Cup's setup preview
now defaults to 5/5 (was a mixed 5/6/10), and Flame Club's own layer
dropped its duplicate stage/count label (`src/components/README.md`).
Scratch Card programs get a real drag-to-scratch canvas reveal (a
progressive enhancement over the existing SVG strokes, which stay the
fallback whenever a 2D context isn't available) and a vendor choice of 3
cover materials — gold foil, sealing wax, or a ticket stub — picked at
`/setup` (`src/components/README.md`, `src/lib/README.md`). Stamp Card
programs likewise get a vendor choice of 5 stamp skins (classic dots, wax
seal, ink stamp, punch hole, charm) and an accent color. These originally shipped free for every
vendor with no Pro gate; the current Pro requirements are described below. None of LoopKit's 3 researched competitors gate
either a mechanic's card type or customization this granular
(`src/components/README.md`, `CHANGELOG.md`). A vendor-dashboard redesign is
underway (`docs/superpowers/specs/2026-09-08-vendor-dashboard-redesign-design.md`):
Overview, Counter and Customers rebuilt around the vendor's real questions
(are regulars still coming, what is the reward liability costing me, who to
act on today), split into 5 sub-plans, all now landed: pure `stats.ts`
helpers (`returnRate90d`, `regularsGoneQuiet`, `cardsNearReward`); an
optional per-program reward cost (SGD, migration 0045); `/dashboard`
rebuilt as the vendor Overview (briefing, self-explaining base stats,
7/14-day visits trend, worth-a-look, reward-cost panel); a scan-first
Counter (empty-until-loaded active card, inline new-customer, printable
join poster, one-level Undo; 44px touch controls and a "Serve a customer" primary action); and Customers segment chips + sort + a
per-row Serve (the default customers view is keyset-paged at 50; other segments and sorts read the full set, see `src/app/dashboard/customers/README.md`). Phase 1 shipped ungated
(`src/app/dashboard/{overview,counter,customers}/README.md`). Editing a card that customers already hold now confirms the change first, and newly earned rewards expire after 90 days unless the vendor clears that field. Program mechanics, stamp visual styles, custom stamp color, and the shop-poster's "via LoopKit" line are now Pro-gated (`src/lib/program.ts`'s `Entitlement`); a free vendor still previews every option, only Save is blocked server-side.

Vendors run a stamp/points program from `/dashboard` (programs, cards,
stamping, flame progress, "lucky" chance rewards); customers collect and view
cards from a phone-friendly `/c` flow via QR. A returning customer on the
device where a card was saved sees it without retyping their phone (shown
masked); referral links still go through the form. An opened card also lists
"Recent visits", the last 10 card events at that shop in Singapore time, without
staff adjustment reasons. A vendor's day-2 correction
tool for a classic Stamp card — a reasoned `+`/`-` adjustment, not a full
card reset — lives on each customer's own `/dashboard/customers/[phone]`
detail page, alongside their cards across every program and full activity
history. First-run program creation at `/setup/new` walks through a real
Type → Basics → Rules step sequence instead of one long page — editing an
existing program keeps the original single-page layout. Includes a
scratch-card /
wheel reward layer, tiered plans, and an admin console for vendor
management. `/setup`'s type picker groups by mechanic, not raw DB type —
Stamp Card, Growth (Flame Club/Sprout/Fill the Cup), Points Club, and
Chance Card (Wheel/Scratch/Lucky Tap) — whose Basics editor shows odds as a
live percentage, not a raw weight, and whose `/setup` preview plays a spin/
scratch reveal animation before the win/lose result lands. Lucky Tap renders
its own "tap for a surprise" mystery-box visual (`LuckyBox`), on both the
preview and the real `/c` card, instead of the generic stamp-dots counter
real stamp/plant cards use. Every card type shares one `CardShell` wrapper
(`src/components/card-shell.tsx`) giving it a capped pointer-tracking 3D
tilt — pure CSS, deliberately no three.js/animation-library dependency
(see `docs/superpowers/specs/2026-07-25-loyalty-card-animation-polish-design.md`).
The Wheel drives its spin via a real `requestAnimationFrame` physics
simulation (not CSS), owns its own win/lose result overlay (derived
directly from the landed segment, rendered on the wheel itself), and its
segments can take a vendor-picked color via `@merqo/ui`'s `ColorPicker`. The dashboard's
account-menu trigger, order, and content
deliberately mirror QKit's (see `src/app/dashboard/dashboard-nav.tsx`) — a
cross-kit consistency goal, not a coincidence. Theme is "Sealing Wax" (`src/app/globals.css`, as of 2026-08-19) — an
oxblood-crimson primary plus an antique-brass counter-tone, pushed
darker/denser than the prior "Raspberry-Rose Punch & Gold," which itself
had replaced the earlier, dimmer "Mulberry & Gold" chosen to read as
celebratory rather than moody-fintech. `src/lib/brand.ts`'s
ImageResponse-generated favicon/apple-touch-icon carries the same
rebrand. Form fields keep their
primary copy to one short line, pushing rationale/edge-case detail into a
shared tap-to-open `(i)` info tooltip (`@merqo/ui`'s `InfoTooltip`).
The login, reset-password and MFA pages render inside `@merqo/ui`'s `AuthShell`, `/admin` inside `AdminShell` (via `src/app/admin/admin-frame.tsx`), the customer search uses `SearchField` and the shop-link copy uses `CopyButton`.
The login form (`src/features/auth/components/login-form.tsx`) wraps `@merqo/ui`'s `LoginForm`,
surfacing auth/server errors as inline `role="alert"`
messages with generic copy (the raw error is logged); its post-navigation success branches `await`
`navigatingAway()` (from `@merqo/ui`) so the submit button
doesn't visibly re-enable mid-transition to `/dashboard`. Google OAuth
sign-in forces the consent screen to English (`hl=en`), matching the
same fix in paykit/merqo. The vendor-wide `/dashboard/stats` page now
also shows a "By mechanic" breakdown (`src/lib/stats.ts`'s
`getVendorMechanicBreakdown`) — which of Stamp/Growth/Chance Card is
actually driving redemption, shown only when a vendor runs 2+ mechanics.
Stamp programs can also opt into a birthday bonus (migration `0041`,
`loopkit.customer_set_birthday`, requiring saved card proof, plus a lazy check-on-next-visit trigger on
`stamp_events`) — see `src/features/card-check/README.md`.

`@merqo/ui` bumped to v0.32.0 (2026-09-22), for currency. It adds
`ImageUploader`'s `deferUpload` mode (upload on save instead of on pick);
this app doesn't need it, because its only uploader is the profile icon,
which saves the moment an image is picked.

`@merqo/ui` bumped to v0.31.4 (2026-09-22), for its new
`storagePathFromPublicUrl`. Replacing or removing a profile icon now deletes the
old image from storage (`removeReplacedAvatar` in
`src/lib/image-upload-adapter.ts`); before this, every avatar change orphaned one
file, because `ImageUploader` names each upload randomly.

`@merqo/ui` bumped to v0.31.3 (2026-09-22), which also stops `resizeToWebp`
mislabelling a PNG as WebP on browsers that cannot encode WebP. The public
`vendor-images` bucket now enforces 5 MB and JPEG/PNG/WebP itself (migration
`0047`) rather than relying on the browser resize. Before that, v0.31.2
(2026-09-19): v0.31.0 replaced the
package-wide `"use client"` banner with per-module directives, so a
plain-data export is a real value inside a Server Component rather than an
opaque client-reference stub — the root cause of the 2026-09-18 RSC
crashes. It also promoted four modules LoopKit had its own copy of:
`safeRedirectPath`, `resizeToWebp`, `BackToTop` and `GoogleMark`.
`src/lib/image-upload-adapter.ts` stays local — the Storage bucket and
object path are LoopKit's own. `src/app/admin/health-badge.tsx` now renders
through `StatusBadge` (gold-tinted `active` keeps the reward motif). v0.31.1 fixes a latent `resizeToWebp` bug where a dotless
filename yielded the whole name as its extension. Which kit uses which
shared export is tracked in `../merqo-ui/docs/usage-matrix.md`.

Bumped `@merqo/ui` to v0.42.1 (pinned by commit `53ec5ba`), which also supplies `PageHeader`, `StatCard`, `ConfirmDialog`, `EmptyState` and `TierChip`. Earlier, v0.41.0: the nav badge, `/dashboard/plan` and the admin vendors table take their tier text from the shared `tierLabel` (Free / Starter / Pro); stored tier values are unchanged. Earlier, v0.39.0: `/dashboard/plan` now fetches merqo's plan catalog (`/api/plans`) server-side and renders the shared `PricingLadder` instead of a local feature table; LoopKit stores no plan prices and shows a calm fallback line when the catalog is unavailable.

Dashboard pages use `@merqo/ui`'s `PageHeader` and `EmptyState` (v0.42.1, pinned by commit `53ec5ba`; no local copies), so every screen opens with the same eyebrow, single h1 and action, and every empty list offers a next step. The header keeps its default bottom margin: a `mb-0` on it cancels the parent's `space-y-*` gap, which is a zero-specificity `margin-bottom`.

The admin MFA form and the landing wordmark are thin wrappers over `@merqo/ui`'s `MfaForm` and `Wordmark` (`src/app/mfa/README.md`, `src/components/landing/README.md`).

## Stack

Next.js 16.4.6 (clears GHSA-mfr8-8qww-v76h) · App Router · Turbopack · TypeScript strict · Tailwind v4 ·
shadcn/ui (new-york; every primitive comes from `@merqo/ui/primitives` v0.46.0, none are kept locally) · React Hook Form · Zod · Supabase (`@supabase/ssr`) ·
Vitest 4 · pnpm 11 · Node ≥24.22.1 · deploy target: Vercel

Vercel deploys only `main` (`git.deploymentEnabled` in `vercel.json`), so PR
branches have no automatic preview. Deploy a branch on demand with the
`vercel` CLI.

`@merqo/ui` bumped to v0.27.0 (2026-09-15), which adds `DashboardTours` — a
route-matched multi-tour router for kits with more than one dashboard-page
tour (QKit's first consumer); purely additive, this kit's own `DashboardTour`
usage is unchanged.

## Commands

```bash
pnpm dev            # dev server — http://localhost:3000
pnpm build          # production build
pnpm test           # run test suite (vitest, 1675 tests)
pnpm test:mutation  # stryker mutation testing (scoped to src/lib; advisory)
pnpm test:e2e       # playwright e2e smoke (needs local Supabase up)
pnpm check          # prettier --check + eslint + tsc --noEmit
pnpm dlx knip@6.44.2 --no-progress  # dead-code scan (config: knip.json)
pnpm format         # prettier --write
```

## File layout

```
src/app/dashboard/     — vendor console (programs, cards, stats; routes have loading skeletons)
src/app/c/              — customer-facing card view (QR entry point)
src/app/setup/          — vendor onboarding (one loading skeleton covers the segment): /setup programs list, /setup/new, /setup/[programId]/{edit,migrate,prep,schedule} At the plan's program limit, /setup shows a "More programs with Pro" teaser linking to /dashboard/plan instead of "+ New program", and /setup/new shows a plain wall with a "Back to your cards" button.
src/app/admin/          — merqo-team admin console (shared overview, vendor and activity templates at one admin width; routes have loading skeletons)
src/app/login/          — auth pages
src/app/api/health/     — public GET /api/health uptime probe (200 with status and timestamp; no auth, no data access)
src/lib/engine/         — stamp/points/lucky-reward core logic
src/lib/program.ts      — program CRUD + rules
src/lib/cards.ts        — customer card state
src/lib/loyalty.ts      — stamping/redemption flow
src/lib/stats.ts        — vendor-facing metrics
src/lib/merqo-customer-notify.ts — notifyCustomerByPhone/notifyVendor: kit → merqo HTTP calls (customer Telegram reuse + vendor alerts via merqo's shared bot)
src/lib/merqo-vendor-status.ts — reports status/metrics to merqo over HTTP
src/lib/supabase/       — browser / server / service clients (schema: loopkit)
src/components/         — wheel, scratch-card, flame-layers, cup, points-bar, stamp-dots, etc.
supabase/migrations/    — SQL schema + RLS (0075: per-visit stamp QR)
```

Touch devices (@media (pointer: coarse)) get 44px minimum buttons and fields; desktop density is unchanged. See src/app/globals.css.

## Data model

Owns the `loopkit` schema in the shared merqo Supabase project. All
Supabase clients are scoped to `db: { schema: "loopkit" }` — LoopKit never
reads/writes another kit's schema (e.g. QKit's) directly. Cross-kit data
goes over HTTP (the merqo metrics API), except four deliberate exceptions,
all same-Postgres-instance `SECURITY DEFINER` RPCs, never a raw
cross-schema query: a vendor's stall name and social links live in the
shared `merqo.vendor_profile` table (`get_or_create_vendor_profile`/
`patch_vendor_profile`, see `src/lib/merqo-vendor-profile.ts`); vendor NPS
feedback (the dashboard's "Share feedback" sheet) is submitted straight
into the shared `merqo.vendor_feedback` table (`submit_vendor_feedback`, see
`src/lib/merqo-vendor-feedback.ts`) instead of a local table — LoopKit's own
`loopkit.feedback` table is now historical-only (one-time backfilled into
`merqo.vendor_feedback` by migration `0030`); the dashboard's "Get
help" Sheet (`@merqo/ui`'s `HelpSheet`, opened from `dashboard-nav.tsx`'s
`AccountMenu`) submits straight into the shared `merqo.support_messages`
inbox (`submit_support_message`, see `src/lib/merqo-support.ts`) —
triaged from merqo's own cross-kit admin console, with no LoopKit-side
table at all; and customer identity is mirrored into the shared
`merqo.customers` table (migration `0035`) by the same two SQL triggers
that already sync LoopKit's own local `loopkit.customers` table on card/
stamp-event inserts (`loopkit.sync_customer_on_card`/
`sync_customer_on_activity`, called from a trigger body, not application
code) — additive only, LoopKit's own dashboard still reads
`loopkit.customers` directly, and the write is guarded to silently no-op
if `merqo.upsert_customer` doesn't exist (a LoopKit-only local `supabase
start` has no merqo schema at all). See
`docs/business/2026-07-21-profile-settings-page-standard.md` (in the parent
`Merqo Business/docs/` repo) for the locked cross-kit pattern.

Customer PII retention (migration `0065`): pg_cron deletes every row held
for a vendor and phone after 24 months of inactivity, and `loopkit.feedback`
after 24 months. A customer can also erase their own data at one shop from
the card view (`loopkit.customer_erase`, gated by the card token).

Plans and pricing are owned by merqo. merqo pushes each vendor's entitlement to
`POST /api/merqo/entitlement` (bearer `MERQO_PROVISION_SECRET`), and LoopKit
stores it in `loopkit.vendor_entitlements` (migrations `0066` to `0070`, which
also drop `vendor_pro`, `pricing` and `upgrade_requests`). `isPro()` and
`loopkit.is_pro` read that cache: Pro means tier `paid` and a `valid_until` that
is null or in the future, so a lapse applies without a new push. A push whose
`issued_at` is not newer than the stored one is ignored. `/dashboard/plan` shows
the plan name with no price and points vendors to their merqo account; there is
no admin pricing form or Pro toggle in LoopKit any more. The free-tier limits
are unchanged. See `src/app/api/merqo/entitlement/README.md`.

Reward-redemption vendor alerts route through merqo's own shared Telegram
bot (Phase A2, `docs/superpowers/specs/2026-08-16-vendor-telegram-connect-design.md`):
`redeemAction` calls `notifyVendor` (`src/lib/merqo-customer-notify.ts`),
which posts to merqo's `POST /api/merqo/notify-vendor` (bearer
`MERQO_CUSTOMER_SECRET`, same env vars as the customer notify call below).
LoopKit no longer runs its own Telegram bot/webhook/tables for this — that
retired Phase A infrastructure (`loopkit.vendor_telegram`/
`loopkit.telegram_link_tokens`, migration `0036`, dropped by migration
`0037`) required a vendor to connect once via a LoopKit-hosted deep-link QR;
a vendor who'd linked LoopKit's own bot must reconnect once, from the
Telegram alerts card on LoopKit's or merqo's profile page instead — no data carried over. A missing connection or a send
failure is caught and logged, never affects `redeemAction`'s own returned
result. While connected, the card also offers "Send test", which posts a fixed
message to the same endpoint.

`redeemAction` also calls `notifyCustomerByPhone` (`src/lib/merqo-customer-notify.ts`)
as a sibling to that vendor alert — LoopKit's reuse-only half of the
cross-kit customer Telegram-connect design. It posts to merqo's
`/api/merqo/notify-customer` in its `phone` lookup mode (bearer
`MERQO_CUSTOMER_SECRET`, both env vars optional) so a customer who already
connected Telegram via QKit _with a matching phone number_ also gets a
redemption confirmation — no connect flow on LoopKit's side, and a failure
never affects `redeemAction`'s own returned result. See
`docs/superpowers/specs/2026-08-16-customer-telegram-connect-design.md`.

That call is gated by a fast-follow vendor-level on/off toggle
(`loopkit.vendor_notify_settings`, migration `0038`; default on, opt-out —
the customer already consented by connecting Telegram, this only lets a
vendor who finds it off-brand turn it off): `redeemAction` reads the
vendor's row via `customerNotifyEnabled` and skips the call only when a
row exists AND the flag is explicitly `false` — a vendor with no row at
all (never visited `/dashboard/settings`) still gets the call. A vendor
flips it from a switch there (`src/app/dashboard/customer-notify-settings.tsx`,
`saveCustomerNotifySettingsAction`), which upserts its own row directly
under RLS (`for all` own-row policy, not service-role-only). See
`docs/superpowers/specs/2026-08-16-customer-notify-vendor-toggle-design.md`.

Separately, every vendor with a stamp program (Free or Pro) shows it on QKit orders by default and can switch it off
(migrations `0071`, `0072`; a vendor with no `qkit_earn_config` row offers its oldest active stamp program)
so customers can earn a stamp from a completed
QKit order (`src/app/dashboard/qkit-earn-settings.tsx`) — this is a pull-model
claim link, not push automation: QKit shows a stamp card on the
customer's order page, which sends them to LoopKit's own `/earn?order=...`
page to enter their phone number and claim it (`src/app/earn/`). A browser that already holds a proven saved card gets a one-tap "Claim stamp" showing the masked number instead (order links and counter codes alike), with "Use another number" to switch to the typed form. Existing customers must also supply their saved card token, directly or through the HttpOnly proof cookie; the shop assists with lost-card recovery. This is a claim flow rather than
the stamp being awarded automatically the moment the QKit order completes.

Host/couple-facing referral mechanic for event-cart vendors (migration
`0040`, `src/app/dashboard/referrals/`): a wedding guest is a one-off the
vendor will likely never see again, but the host (bride/groom/organizer) who
chose this vendor is a real repeat/referral relationship worth rewarding.
This is credit-routing on an EXISTING program a vendor already runs, not a
sixth engine `type` — `loopkit.referral_hosts` (`vendor_id`, `program_id`,
`host_phone`, `label`, a unique `referral_code`, `guest_count`) names one of
the vendor's own active programs plus a host phone, and the vendor shares
the resulting `/c?v=<vendorId>&ref=<code>` link. `checkStatusAction`
(`src/features/card-check/api/check-status-action.ts`) calls the service-only `customer_join`
RPC with the vendor, normalized phone, saved card proof and optional referral
code. Existing customers must prove possession of a card before receiving card
or voucher tokens; fresh enrollment saves an HttpOnly proof cookie. A referral
code is scoped to its vendor, self-referrals do not credit the host, and the
unique `(referral_host_id, guest_phone)` ledger prevents duplicate guest credit.
Stamp credits commit in SQL. For other types, `completeReferralCredit` reads a
snapshot and calls `apply_referral_credit_checked` with bounded retries so a
concurrent visit cannot overwrite newer state. Pending credits can be retried
on a later join. Birthday rewards are supported; VIP tiers and wallet passes
remain separate roadmap items.

Points Club becomes a real accumulate-then-spend reward shop (migration
`0043_loopkit_points_reward_shop.sql`, `docs/superpowers/plans/2026-09-04-points-club-reward-shop.md`),
in a vendor-chosen redemption mode per program: **catalog** mode lets a
vendor define fixed-point reward items; once a customer has enough points,
`selectPointsRewardAction` calls `customer_select_points_reward` with saved card proof, which spends the
points and mints a `reward_vouchers` row carrying its own `voucher_token`
(mirroring `cards.card_token`) — the customer's card view shows it as a
pending voucher (`checkStatusAction`'s `activeVouchers`, sourced from
`customer_join`'s validated cards payload) until a vendor scans it on
the new `/dashboard/redeem-voucher` screen, which calls `voucher_by_token`/
`redeem_voucher_by_token`. **Offset** mode skips the voucher step entirely:
a vendor spends a customer's points as a dollar discount right at the
counter via `applyPointsOffsetAction` (`apply_points_offset`). Scanning a
customer's QR resolves through the same `resolveTokenAction` either mode
uses for a normal card — it now returns a discriminated union so a scanned
voucher token routes straight to `/dashboard/redeem-voucher` instead of the
regular card-serving flow.

A signed-in vendor is gated on having accepted merqo's current Terms of
Service and Privacy Policy before reaching `/dashboard`/`/setup`:
`requireCurrentLegalAcceptance` (`src/lib/legal-gate.ts`) is wired into
`requireVendor` (`src/features/auth/api/require-vendor.ts`), LoopKit's
single vendor-gate entry point, so there's no second call site to wire.
LoopKit owns no acceptance record itself — merqo does
(`merqo.legal_acceptances`) — so the gate calls merqo's `GET
/api/merqo/legal-status`, throttled to once per 5 minutes per vendor email
by a local TTL cache, `loopkit.legal_check_state` (migration
`0044_legal_check_state.sql`, service-role-only, zero client-facing RLS
policies). When merqo gives no answer, a cached "current" less than 24 hours
old still passes. A vendor whose acceptance is missing or older than `@merqo/ui`'s
`LEGAL_VERSIONS` is redirected to `/legal/accept`, which posts to merqo's
`POST /api/merqo/legal-accept` once per doc type (`terms`, `privacy`) with
the vendor's IP and user agent, then primes the local cache and redirects
onward. The IP is read only from `x-vercel-forwarded-for` or `x-real-ip`
(never the client-controlled `x-forwarded-for`) and recorded as `unknown`
when neither holds one; an unset or empty `MERQO_BASE_URL` means
`https://www.merqo.io`. `/legal/terms` and `/legal/privacy` render `@merqo/ui`'s shared
`<LegalDocument>` content (now with a "← Back" button) and are also linked
from the landing footer. As of `@merqo/ui` v0.25.0, acceptance no longer
collects a typed legal name — just the agree checkbox — since a plain
ToS/Privacy clickwrap doesn't need a signatory name for evidentiary
strength beyond the record above. `/about` renders that same release's
shared `AboutMerqo` component (the QKit origin story, one source reused
by every kit's own `/about` page), linked from the landing `Footer` and, from 640px up, the `Nav`.
`/faq` renders the shared `FaqPage` with LoopKit's own ten rows in three
groups, linked from the `Nav`; it is not a nonce route.

Anonymous card actions (`/c` check, `/earn` claim) are rate limited per IP and
per phone through a Postgres counter that fails closed, and a referral host
earns at most 5 guest credits per 24 hours (migration `0064`).

PDPA marketing consent (migration `0061`) is an append-only
`loopkit.marketing_consents` log per vendor and customer phone. The latest
row decides the current state, and no row means not opted in. Customers opt
in with an unticked checkbox on `/c` or `/earn`; the wording names the shop
and the channels and is stored with its version. They withdraw (and re-opt in) from their
own `/c` card view with a confirmed "Stop marketing messages" button, and a vendor can record an in-person withdrawal (never an
opt-in) on the customer detail page, which shows Opted in, Withdrawn or Never asked. Counter and referral host phones capture
no consent. No marketing send exists yet. Any future SMS, voice or fax send
must also add a DNC Registry check, as set out in
`docs/superpowers/specs/2026-10-21-pdpa-marketing-consent-design.md`.

## Docs

- Deploy runbook: `docs/DEPLOY.md`, including Staging (`loopkit-staging.merqo.io`,
  previews on the shared staging Supabase project, `scripts/staging-migrate.sh`)
- Staging sync pushes with the merqo-staging-sync GitHub App token, because a ruleset limits `staging` pushes to that app
- Source: `github.com/merqo-io/loopkit`; `@merqo/ui` installs from `github:merqo-io/merqo-ui`, pinned to the commit tagged `v0.91.0` (`ccc9f9e2`); `pnpm-workspace.yaml` allows its build for that commit only
- Plans/specs: `docs/superpowers/`
- Nonce coverage: `src/app/nonce-routes.test.ts` pins that `/auth/callback`, `/auth/confirm` and `/auth/confirm/verify` get a CSP nonce
- Release history: `CHANGELOG.md` (latest release 0.4.2)
- Card animation reduced-motion checks (`CardShell`, `ScratchCard`, `Wheel`, setup preview) use `@merqo/ui`'s `usePrefersReducedMotion`; there is no local helper
- Dashboard nav: Counter, Customers (with a Referrals link strip), Activity, Stats; Settings lives in Profile and Programs in the account menu (see `CHANGELOG.md`)
- Dependency security overrides (force-patched transitive CVEs, each
  scoped/commented with its advisory ID, e.g. browserslist
  GHSA-c83g-rgw3-j3cx; scoped overrides pin minimatch 11.0.25 and qs >=6.16.1 to clear GHSA-g3hv-75wg-m249 and GHSA-6pq8-jhm2-2vcw): `pnpm-workspace.yaml`. `.claude/ci-gates.sh deps`
  (a fail-closed `pnpm audit` gate over production and dev dependencies, any severity) is CI's hard gate
  (`ci.yml` and `security.yml`) — bump the
  relevant floor there when a new advisory lands rather than waiting on
  the upstream package to update.
- cross-spawn is pinned to 7.1.2 via `pnpm-workspace.yaml` overrides (GHSA-ghv9-86vm-4v8m).

See `AGENTS.md` for engineering rules and skills. `AGENTS.md` is kept under 200 lines because it loads into every agent session; the reference material it points to is `docs/FILE-LAYOUT.md`, `docs/DATA-MODEL.md`, `docs/meta/ai-harness-reference.md` and `docs/meta/templatecentral-adoption-log.md`.

## Structure

### Contents

- `.claude/` — Claude Code harness: hooks, project skills, harness manifest
- `.github/` — CI workflows
- `.husky/`: hooks for clones whose `core.hooksPath` still points at it
- `.lefthook/`: scripts that `lefthook.yml` runs from git hooks
- `scripts/`: merge gates and operator scripts
- `docs/` — deploy runbook, superpowers specs/plans, CONSTITUTION
- `e2e/` — Playwright end-to-end smoke, signed-out route-protection, core vendor/customer flow and touch layout tests of the Counter scan button (all run without Supabase provisioning)
- `src/` — application source (App Router pages, lib, components)
- `supabase/` — SQL migrations and seed data
- `test/` — Vitest unit/integration tests

### Connectivity

`src/app/` (App Router pages) composes from `src/lib/` (domain logic, Supabase
clients, the stamp/points/lucky engine) and `src/components/` (shared UI).
`supabase/migrations/` is the schema that `src/lib/db-types/` mirrors by hand
(`src/lib/types.ts` is the barrel over those files) and `src/lib/supabase/`
connects to at runtime. The types are not generated, so a migration that
changes a table needs a matching hand edit there (the `/supabase-migrate` skill
applies migrations but does not touch the types). `test/` mirrors `src/`'s
structure one-to-one for unit/integration coverage; `e2e/` drives the app
as a browser would, independent of that structure. `.claude/` and
`.github/` are the enforcement layer around all of the above — they gate
what can be committed/merged but contain no application logic themselves.

Customer pages `/c` and `/earn` share `CustomerShell` (`src/components/customer-shell.tsx`); see `CHANGELOG.md`.

## October 2026 audit status

Prepared migration `0048` restricts internal reward writes, validates QKit earn claims, and creates vouchers for earned stamp thresholds while preserving birthday bonuses. It is not applied to production; see [the audit evidence](docs/loopkit-audit-2026-10-08.md) for source coverage and disposable database CI validation.

Prepared migration `0049` adds atomic referral state comparison and recoverable pending-credit retries. See the audit evidence above; database execution remains outstanding.

Prepared migrations `0050`–`0060` also address atomic program replacement, plant and stamp redemption, visit concurrency, retired RPC privileges, points/voucher locking, saved-card authorization for customer actions and QKit claims, audit-table privileges, and historical feedback writes. Disposable CI applied the complete prerequisite migration chain and passed all 284 PostgreSQL assertions in 14 suites. Production rollout and separate multi-session isolation tests remain outstanding; CI does not establish production application.

Component ownership and preserved behavior for the current reuse cleanup are recorded in [the component reuse specification](docs/meta/2026-10-10-component-reuse-spec.md).

The AI harness follows Protostar 9.0.2: hook commands are anchored on the project directory, git hooks run through `lefthook.yml`, and CI runs the gates in `.claude/ci-gates.sh`, including the fail-closed dependency audit with expiring suppressions only in `.claude/dep-audit-allow.txt`. `docs/harness.md` describes the gates.

## Security headers and MFA

`src/proxy.ts` sets the CSP (nonce on per-request routes) and `X-Robots-Tag` off production. The admin area requires TOTP MFA; see `src/app/mfa/README.md` and `docs/security/`.

## Lint

`eslint.config.mjs` consumes the shared `@merqo/ui/eslint` preset (comment and directive hygiene, size and complexity limits, no colour literals or em dashes in `src`). `eslint.config.test.ts` asserts the key rules stay at `error`. Colour literals are allowed only in `src/lib/brand-icon.tsx`, `src/app/global-error.tsx` and `src/lib/tokens/`. Two baseline blocks list the files over the size or complexity limits; the split-long-files task shrinks them.

Vendor-facing plan-limit copy states what the plan includes. In the setup wizard, Pro-only options are never selectable: the Type step shows the free card as the selected choice plus one collapsed "Unlock more card types with Pro" row, and locked stamp looks and custom colours are one teaser line, each linking to `/dashboard/plan`. The server-side gate error copy still just states what the plan includes.

Route loading skeletons come from `@merqo/ui` (`ListSkeleton`, `StatTileSkeleton`, `DataTableSkeleton`) under `components/loading-header.tsx`. The counter and setup edit-impact dialogs use the shared `ConfirmDialog`, and the counter empty state uses `EmptyState`. The login and reset-password forms stay local because their zod and React Hook Form validation, wordmark shell and reset-sent notice are not covered by the shared forms. Touch targets on setup chips and overview program links reach 44px on coarse pointers, and visit bars are tappable.

Customer-facing selects and buttons (`birthday-field.tsx`, `check-form.tsx`, dashboard `scan-button.tsx`) use the shared `@merqo/ui` Select and Button primitives with 44px touch targets. `/c` without a shop link lists the cards saved on this browser under "Your cards", or, with none, shows a next-step message and a link home.

New vendors get a default program named "Stamp card" (migration 0073); the plan page links to the merqo account and treats the legacy "starter" tier as Pro.

The QKit reward code can be a percent, a dollar amount or one free menu item at a chosen QKit booth (migration 0076); the vendor picks the booth and item in profile settings.

Governance files (`AGENTS.md`, `DESIGN.md`, `docs/CONSTITUTION.md`) write kit names in PascalCase and the umbrella brand as lowercase merqo; identifiers, paths and schema names keep their original form.
