# app

## Purpose

App Router root for LoopKit — global layout, fonts, and theme; root error/404
boundaries; the landing page; and the top-level route groups for the vendor,
customer, and admin surfaces.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`, including the alert dialog, popover, toggle and toggle group; no local primitives remain.

## Contents

- `actions/`
- `admin/`
- `faq/` — `FaqRoute`, the public `/faq` page: `@merqo/ui`'s shared `FaqPage` with LoopKit's own copy (three groups, ten rows, no closing line, JSON-LD on), wrapped in `Nav`/`Footer`
- `about/` — `AboutPage`, the public "Why merqo" page: `@merqo/ui`'s shared `AboutMerqo` component (the QKit origin story, one source reused by every kit's own `/about`), wrapped in LoopKit's own `Nav`/`Footer` with a "Back to LoopKit" CTA
- `api/`
- `apple-icon.tsx` — 180×180 Apple touch icon, generated at request time via `next/og`'s `ImageResponse` from `@/lib/brand`'s `loopkitIcon` mark — no static asset
- `auth/` — `callback/` (OAuth and email-link code exchange) and `confirm/` (token-hash email links: Continue page plus POST verifier)
- `c/`
- `dashboard/`
- `earn/`
- `error.tsx` — client root error boundary: renders `ErrorPage` from `@merqo/ui` with the LoopKit wordmark and the original copy (eyebrow "Something went wrong", "That did not load", the flaky-connection sentence, "Try again"); logs the error once and shows a "Reference: <digest>" line when Next supplies a digest
- `global-error.dom.test.tsx` — tests for `GlobalError`: static markup has its own html/body/main and the heading, and a touch on "Try again" calls `reset()`
- `global-error.tsx` — client root error boundary rendered only when the root layout itself throws: renders `GlobalError` from `@merqo/ui` (no "Something went wrong" eyebrow: the shared component has none, unlike `error.tsx`) with inline literal copies of the light tokens, `radius` 0.75rem and a system font stack. The shared component has no wordmark slot, so the LoopKit wordmark is not shown here
- `globals.css` — Tailwind v4 theme ("Sealing Wax" as of 2026-08-19, the founder-approved cross-kit brand pick — oxblood-crimson primary + antique-brass counter-tone, replacing "Raspberry-Rose Punch & Gold," which itself replaced the earlier "Mulberry & Gold" — verified color-psychology research found brightness/saturation, not hue family, drive whether a color reads as "rewarding" vs. "moody," so the brand hue moved from magenta-plum (~350°) to a brighter, more saturated raspberry-red (~15°) while staying clear of QKit's ember hue range): light/dark CSS custom properties, `stamp-pop`/`card-burst` keyframe animations, reduced-motion overrides; a `@source "../../node_modules/@merqo/ui/dist"` directive so Tailwind scans the shared `@merqo/ui` package's compiled output for the utility classes its components use (otherwise they'd be purged, since the package lives outside this app's own `src/` tree); a `@custom-variant dark (&:is(.dark *))` declaration plus a `.dark { ... }`/`.dark body { ... }` class-selector pair (replacing the old bare `@media (prefers-color-scheme: dark)` blocks) so dark mode is driven by next-themes' `.dark` class toggle, not pure OS preference — same token values, just reachable manually now; the body uses the plain background token; the brass/sealing-wax `.warm-wash` layer (rendered by `WarmWash` in the root layout) is omitted on public pages and kept elsewhere, and the landing has no entrance animation; also `lucky-box-shimmer`/`scratch-reveal-shine`/`scratch-draw-in` keyframes (`src/components/lucky-box.tsx`/`scratch-card.tsx`'s card-animation-polish pass), each with its own reduced-motion override (the older `scratch-stroke-sweep` keyframe was removed — `ScratchCard`'s scratch reveal is now an SVG mask/`.scratch-draw-in` keyframe reveal, not a CSS transition; `card-shell-sheen-drift` was also removed — `CardShell`'s idle sheen read as an ugly artifact per user feedback, not a holographic shine, and was dropped entirely); also the flame-club keyframe set (`src/components/flame-layers.tsx`'s hand-drawn campfire redesign — `flame-flicker-outer`/`-inner`, `flame-glow-pulse`, `flame-spark-rise`, `flame-wisp-drift`, `flame-ember-pulse`, `flame-spark-pop`, `flame-smoke-drift`, `flame-spark-fade`, replacing the earlier single `flame-flicker` oscillation now that each flame layer has its own outer/inner/glow/spark/wisp pieces), each registered as its own `--animate-*` theme token and applied `motion-safe:`-gated, same convention as `stamp-pop`; also `.tour-example`/`.tour-example-row`/`.tour-example-label`, styling for the inline stamp-card preview `src/components/tour-steps.ts` injects into the onboarding tour's first-step `description` via driver.js's `innerHTML` rendering (the progress text itself renders the real `stampStrategy.progress()` output, not a hand-copied pill, so it can't drift — see `../../../docs/superpowers/specs/2026-08-25-tour-example-badge-drift-fix-design.md`); `--card`/`--popover` were fixed to differ from `--background` in both modes after the Sealing Wax rebrand had accidentally collapsed them to the same value, with both deltas later widened further after reading as too subtle; also a `@media (pointer: coarse)` block that lifts buttons (except `xs`, which gets an invisible 44px hit area), inputs, select triggers and menu items to 44px, plus the `.tap-area` utility, and `--text-2xs`/`--text-xs-plus` small-text tokens; also a `--warning` token (amber, 4.5:1 for `text-warning` on its 12% tint in both modes) and the `--art-*` game-art tokens (see `src/lib/tokens/README.md`); also a `--success` token (emerald, darkened in light mode for 4.5:1) exposed as `--color-success` for `@merqo/ui`'s `DeltaPill`; also `plant-sway`/`--animate-plant-sway`, `Plant`'s idle ±2° stem sway, `motion-safe:`-gated same as the rest. The `.warm-wash` layer is hidden while the festive sign-in decoration is on the page.
- `icon.tsx` — 32×32 favicon (`image/png`), the same generated mark at favicon size, replacing the old hand-drawn `icon.svg`
- `layout.tsx` — `RootLayout`: loads Google fonts (Fraunces — the shared family display face, Plus Jakarta Sans, IBM Plex Mono), sets page metadata, whose description carries no pricing or readiness claim (browser-tab title "LoopKit | Loyalty cards" via a `title.template` of "LoopKit | %s", so login, reset-password, terms, privacy and accept pages set only their own page name), wraps children in next-themes' `<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>` then `<Providers>`, giving `@merqo/ui`'s always-rendered `AccountMenu` Light/Dark/System control something to actually drive
- `legal/` — public `terms/` + `privacy/` document pages (each a one-line Server Component rendering `@merqo/ui`'s `LegalDocument`), plus `accept/`, the interstitial the legal-acceptance gate (`requireCurrentLegalAcceptance`, `@/lib/legal-gate`) bounces a signed-in vendor to when their accepted terms/privacy versions are stale
- `login/`
- `not-found.dom.test.tsx` — jsdom test asserting the full 404 copy and the "Back to home" link
- `not-found.tsx` — branded 404 rendering `NotFound` from `@merqo/ui` ("404" code, "Page not found", the stale-link sentence, one "Back to home" button), e.g. for a stale or mistyped customer card link
- `page.tsx` — `Home`: landing page composing Nav/Hero/CardJourney/LandingFaq/LandingClosing/Footer (with `reserveBackToTop`, the only page that renders BackToTop)/BackToTop, reads the viewer via `getLandingAccount` to toggle authed CTAs and feed the nav's account menu (Sign out). No CTA band above the footer, matching QKit.
- `reset-password/`
- `setup/`

## Connectivity

`admin/` hosts the merqo-team console; `dashboard/` is the vendor console;
`c/` and `earn/` are unauthenticated, customer-facing flows reached via QR
code or link. `login/`, `auth/`, `reset-password/`, and `setup/` form the
authentication chain: `login/` starts a session (email/password, Google
OAuth), `auth/callback` completes an OAuth or recovery
handoff and forwards to `reset-password/` or `dashboard/`, and `setup/`
handles authenticated vendor onboarding. `legal/` is reached both directly
(the landing footer's `@merqo/ui` `LegalFooterLinks`, `page.tsx`) and via
the legal-acceptance gate inside `requireVendor`
(`src/features/auth/api/require-vendor.ts`), LoopKit's single vendor-gate
entry point. `api/` exposes route handlers consumed by the merqo parent
app over HTTP. The root-level files (`layout.tsx`, `globals.css`,
`error.tsx`, `global-error.tsx`, `not-found.tsx`) provide the shared shell,
theme, and error/404 boundaries every route in this tree inherits.

## Shared package note

`page.tsx` now imports `BackToTop` from `@merqo/ui` (v0.31.0) rather than a LoopKit-local copy.

## Parent

[src](../README.md)

`mfa/` is the TOTP enrol/verify page that `requireAdmin()` redirects password-only admins to. `robots.ts` disallows crawling except on production. `login/` and `reset-password/` have `force-dynamic` layouts so the nonce reaches their scripts. `nonce-routes.test.ts` checks those layouts, that every nonce prefix exists, and that the `/auth/*` routes get a nonce.
