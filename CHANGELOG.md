# Changelog

All notable changes to loopkit are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- The staff overview shows quiet programs that need a look (with the shop, the reason and a link), the platform numbers with what they cover, a recent activity table with program and shop links, and counts of switched-on programs by health and of switched-off ones. Staff pages use the wider shared width, and a program page shows its activity and controls side by side on wide screens.
- The staff vendor list shows how many of each vendor's programs are quiet, and when the vendor was last active.
- Bumped `@merqo/ui` to v0.92.1: on very narrow phones the "Connected" badge on the Profile page's Telegram alerts card drops below the title instead of covering it.
- Bumped `@merqo/ui` to v0.92.0: on the Profile page's Telegram alerts card, Send test sits beside Disconnect in the card footer, and both take the full width on phones.
- Bumped `@merqo/ui` to v0.91.0: the Telegram alerts card on the Profile page matches the other profile cards, with the connection status and buttons in a row at the bottom, and Connect Telegram opens a pop-up with the QR code. The code works once, for 30 minutes, and can be renewed in the pop-up.
- Bumped `@merqo/ui` to v0.89.0: the shared admin layout, which also lets a long email in the activity log break after "@" or "." and keeps the vendor list status badge on one line, plus the Telegram alerts card.

### Fixed

- Staff can now remove a customer card that earned a stamp from a QKit order. Removing it also forgets that order, so its earn link can give one stamp again.
- The staff Programs page title no longer sits directly on the table, and the loading placeholder leaves the same gap.
- Page headings on the dashboard's Activity, Counter, Customers (including a customer's page and referrals), Plan, Profile, Redeem voucher and Stats pages no longer touch the card or control below them.
- On phones and tablets the "Serve a customer" button on the Counter page keeps its full height, so its icon, label and caption no longer draw over each other. Its corner marks now show as four brackets instead of a grid, with touch and mouse alike.

### Added

- `GET /api/health`, a public uptime probe that returns a status and timestamp only, logged by the new `withLogging` route wrapper.
- A "Send test" button on the Profile page's Telegram alerts card, shown while connected, sends a test message so you can check that alerts reach your phone.
- A Telegram alerts card on the Profile page to connect, check and disconnect the Telegram connection that all merqo kits share. LoopKit uses it to message you when a full stamp card is redeemed at the counter.
- Staff Activity page: filter by action and date, page through the whole log, and narrow it to one vendor with `?vendor=`. Program rows name the program and link to it, and rows about a vendor link to that vendor's page.
- Staff vendor page at `/admin/vendors/[id]`: plan, programs, customer cards, stamps, rewards, last activity, the vendor's programs and their recent activity. Programs and activity link to it.
- The staff vendor list shows stall names, links each vendor, and searches by email, stall name or ID.
- Festive decorations on the vendor dashboard and the sign-in page during the Chinese New Year, Hari Raya Puasa, National Day, Deepavali and Christmas runs (Singapore dates): a strip under the nav, an ornament beside the wordmark and a pattern in the empty space. The account menu has a per-device Subtle, Colour or Off choice while a run is on. Nothing shows outside a run, on customer pages, on admin pages, on the counter screen or in print.
- A customer who has opened their card sees "Recent visits": the last 10 things that happened on their cards at that shop, in Singapore time. Staff adjustment reasons are never shown.

### Security

- Phone numbers typed into a card-removal reason are replaced with "[phone removed]" before the reason is stored, and are hidden the same way when the activity log shows an earlier row. Stored rows are unchanged.
- Pinned the transitive `parse5` dependency to 8.1.1 (scoped override for 7.0.0 to 8.1.0, reached through jsdom), which fixes GHSA-wp8c-jm64-5g84, a high-severity denial of service.
- The IP recorded with a terms acceptance no longer comes from the client-controlled `x-forwarded-for`: only `x-vercel-forwarded-for` and `x-real-ip` are read, and a missing or non-IP value is recorded as `unknown`. An empty `MERQO_BASE_URL` now counts as unset.

### Changed

- Removing a customer's card in the staff portal now needs a reason and the card's phone number typed in, and nothing is deleted if the audit log cannot be written first.
- Turning a program on in the staff portal runs on the first press; turning it off still asks to confirm.
- The staff portal tabs read Overview, Vendors, Programs, Activity.
- Bumped `@merqo/ui` to v0.85.1: legal documents move to version 2026-12-27, which discloses the encrypted database backup kept on GitHub and corrects brand casing.
- Bumped `@merqo/ui` to v0.85.0: during a festival run the background pattern also runs down both side margins of the dashboard on wide screens, not only under a short page. The counter screen stays plain.
- Bumped `@merqo/ui` to v0.84.0: the festive components, plus the shared fixes from 0.82.0 (audit log columns line up with their values, the admin tab strip shows that more tabs are off-screen). A vendor whose terms were accepted stays signed in for up to 24 hours when merqo gives no answer, instead of being sent to the accept page.
- Bumped `@merqo/ui` to v0.81.0: adds `SkeletonReveal`, `showCount` on `Input` and `Textarea`, a skeleton `delayMs` and `animateValue` on `StatTile`. The `TabsList` indicator slides, popovers scale from their trigger, `DataTable` wraps long tokens and the `PricingLadder` toggle is 44px.
- Pinned the transitive `minimatch` dependency to 11.0.10, which fixes GHSA-3924-r96c-gp9w (Dependabot alert #41, 11.0.6 to 11.0.9).
- Pinned the transitive `semver` dependency to 6.3.2 and 7.8.6 (scoped overrides for the affected ranges), which fixes Dependabot alerts #42 and #44 (6.0.0 to 6.3.1, and 7.x below 7.8.6).
- Bumped the `vite` devDependency to 6.4.6 and pinned its override to the same version, which fixes GHSA-p4f5-76q4-ffq7 (Dependabot alerts #43 and #45, critical).
- Bumped `@merqo/ui` to v0.80.0: the Pro card's founders block now reads "Limited spots" with no count or end date. The plan page notice reads "Try Pro free for 30 days. Free stays free." instead of the charging start date.
- Bumped `@merqo/ui` to v0.76.0 and moved every signed-in dashboard page and its loading skeleton onto `PageContainer`: data and list pages (overview, activity, customers, customer detail, stats) use the `full` width, and counter, profile, plan, redeem voucher and customer referrals use the centred `form` width. The Referrals page gains its own skeleton so it no longer flashes the full-width one, and the overview is now full width at tablet sizes too (it was capped below `lg`), and the overview, counter and referrals pages no longer jump width when loading finishes. `src/app/dashboard/page-width.test.ts` guards against page-specific `max-w-*` caps.
- The sign-in form now says "Confirm your email first. Check your inbox for the link." for an unconfirmed account (Supabase reports this only after the password checks out, so it reveals nothing to a stranger) and "Too many attempts. Wait a minute and try again." when rate limited. Once a sign-up confirmation or reset link is sent, the page heading reads "Check your inbox" instead of "Create your account". Removed the unused `loginSchema`, `react-hook-form` and `@hookform/resolvers`. The reward-applied amount is rounded to whole cents before formatting.
- Aligned loopkit with `@merqo/ui` v0.74.1. Sign-in and the password reset page now use the shared `LoginForm` and `ResetPasswordForm`: controls are 44px, errors come from `authErrorMessage` (a failed sign-in reads "Email or password is wrong. Try again or reset your password.", a duplicate account gets the same neutral sign-up line as any other failure), and "Forgot password?" now shows an inline "link sent" line instead of replacing the page. The local weak-password helper is gone in favour of the shared one. The Terms and Privacy pages render the shared `LegalPage` directly. The Stamp QR dialog polls with `usePolling` (paused while the tab is hidden) on the `paper` tokens. "Copy code" on a QKit voucher is the shared `CopyButton`. The served strip shows a reward-applied amount as `S$5 off` (was `$5 off`). The dashboard tour reads the breakpoint through `useMediaQuery`. Text that was under `text-xs` (Recent activity time, visits chart axis, setup type captions, Lucky Box caption) is now `text-xs`.
- Bumped `@merqo/ui` to v0.74.1: `DialogContent` and `AlertDialogContent` default to a `grid-cols-[minmax(0,1fr)]` column, so a wide child can no longer widen a dialog past the viewport. Nothing in loopkit relied on that widening, so no call site changed.
- Bumped `@merqo/ui` to v0.74.0: the shared `Footer` reserves bottom space for the fixed back-to-top button only when `reserveBackToTop` is passed, so footers on other pages are shorter on phones. loopkit's footer adapter forwards the prop and the landing page, the only page that renders `BackToTop`, passes it.
- Bumped `@merqo/ui` to v0.73.2: the shared Privacy Policy gains an "Order receipts by email" section and lists Resend as a sub-processor, so vendors re-accept it (legal version 2026-12-06).
- Ignore `.vercel` and `.env*` files so the local Vercel link and secrets can't be committed; `.env.example` stays tracked.

### Added

- `/earn` offers a one-tap "Claim stamp" with the masked saved number when the browser holds a proven card for that shop, on both order links and counter codes. "Use another number" opens the typed form, where the saved card is only sent for the saved number, so a second person on the same browser can join. The success screen links to the card, and the recovery message mentions in-app browsers.
- Opening `/c` without a shop link now lists the cards saved on this browser, one row per shop with its progress, each linking to that shop's card. Only shops with a valid device marker are listed; with none, the page keeps the scan-the-QR message and the link home.
- A returning customer who opens `/c?v=<shop>` on the device where their card is saved now sees it without retyping their phone, shown masked. A second HttpOnly cookie signed with `STAMP_QR_SECRET` marks the device, so a photographed card QR or code cannot open the card. Customers who saved a card before this type their phone once more. Without the secret the form behaves as before.
- Earned rewards on the card page show their "Use by" date.
- `GET /api/merqo/vendor-metrics` gives merqo's vendor dashboard the vendor's own loyalty numbers: visits and rewards in the last 7 Singapore days, and cards issued.
- Vendors can set the QKit reward code to a free menu item: pick one of their QKit booths and a priced item, and the code works only at that booth (migration 0076).

## [0.10.1] - 2026-12-03

### Changed

- Repinned `@merqo/ui` to v0.71.0 and replaced the setup flow's local copies with its shared parts: step indicator, sticky action bar, Pro mark and teaser line, card-type tiles, toggle rows and the colour picker. No change to what vendors can do. The colour picker's hex field is now also disabled when the picker is (plans without custom colours); the head-start help icon sits at the top right of its row.

## [0.10.0] - 2026-12-03

### Added

- Per-visit stamp QR for walk-up and cash customers. On the counter, "Stamp QR" shows a full-screen code that refreshes every minute; the customer scans it with their phone camera, opens the earn page, and gets one stamp (joining first if they have no card). Codes are HMAC-signed and valid for 90 seconds, so a screenshot goes stale. Each card can collect one stamp per cooldown (default 60 minutes, vendors pick 5 minutes to 1 day in the Stamp QR screen) and a code stamps a card at most once. Scans are recorded in the stamp ledger with source `scan`. Free for every vendor; paused or archived programs refuse scans. Migration `0075` (`customer_scan_stamp_claim`, `scan_claims`, `programs.scan_cooldown_minutes`). Needs the `STAMP_QR_SECRET` environment variable (32+ random characters).

## [0.9.2] - 2026-12-03

### Changed

- The Type step shows a free vendor the Stamp Card as the selected choice, with one collapsed "Unlock more card types with Pro" row that lists the Pro cards read-only and links to the plan page. Paid vendors still see every card type as a tile.
- Locked stamp looks are one "More stamp looks with Pro" line instead of lock-marked chips, and the stamp colour picker is disabled with a matching line when custom colours are not on the plan. Every Pro lock uses one lock-and-"Pro" mark.
- Switching card type keeps the card name and reward you already typed, including when changing the type of an existing card.
- Plain card names: Progress card, Points card and Lucky draw card.
- In the create flow, Stamp mark and Stamp style moved into the Rules step's "More options".
- A saved draft, or a new or replacement card that names a card type, stamp look or colour the plan does not include, falls back to the Stamp Card, Classic dots and the default colour.

## [0.9.1] - 2026-12-03

### Changed

- The Rules step puts every optional control (head start, card and reward expiry, carry-over, birthday bonus, reward cost) in one "More options (you can change these later)" disclosure, closed when creating a card and open when editing, changing type or prepping a replacement. It opens by itself if a field inside fails validation.
- Plain copy for head start, card expiry, carry-over and reward cost; the reward-expiry hint now says it counts from the day the reward is earned.
- Rules Back and Create sit in the bottom-pinned action bar on phones, with the standard button size.
- Reward cost is only shown when editing a card, since the create, change-type and prep flows never saved it.
- Head-start percentage field and points-to-cash fields use the default input size and describe their unit suffix to screen readers; Rules errors are announced as an alert.

## [0.9.0] - 2026-12-03

### Added

- New-card wizard works on a phone: a compact customer preview on every step, a bottom-pinned action bar, `?step=` in the URL so refresh and Back stay in the wizard, and a saved draft that survives interruptions (invalid drafts are discarded) and clears once the browser lands on the new card.
- "Next: Rules" stays enabled and says what is missing (a card name) instead of sitting silently disabled.
- Stepper marks the current step for screen readers.

### Changed

- The preview progress count uses tabular numerals alongside the monospace font.

## [Unreleased]

### Fixed

- Brand display casing: kit names read PascalCase (LoopKit, QKit) and merqo is lowercase in visible copy; `@merqo/ui` repinned to v0.70.0.
- Brand display casing in living docs: kit names PascalCase (QKit, PayKit, PrintKit, LoopKit, StockKit), merqo lowercase in prose; identifiers, paths and history unchanged.
- Governance docs (`AGENTS.md`, `DESIGN.md`, `docs/CONSTITUTION.md`) follow the same brand display casing.

## [0.8.5] - 2026-12-03

### Fixed

- Setup no longer offers "+ New program" to vendors at their plan's program limit. A quiet "More programs with Pro" note replaces it, and the direct /setup/new wall now uses plain copy with a "Back to your cards" button.

## [0.8.4] - 2026-12-03

### Fixed

- The Basics step and the schedule-retirement form use the shared Merqo label, input and button styles. Preset chips and the reward toggle report their pressed state, each prize's odds readout is tied to its weight field, and a retirement error is announced and tied to the date field.

## [0.8.3] - 2026-12-03

### Changed

- A customer stops marketing messages from their card page with a "Stop marketing messages" button and a confirmation, and can turn offers back on there. Each choice is a new row in the consent log.
- The customer view shows marketing consent as Opted in, Withdrawn or Never asked, with the date.
- The FAQ says how customers and shops stop marketing messages.

## [0.8.2] - 2026-12-02

### Fixed

- Visits chart axis labels and the landing card-screen stamp labels are sized in rem, so the Text size setting scales them.

## [0.8.1] - 2026-12-02

### Added

- Playwright core-flow e2e: a vendor creates a stamp card program, a customer joins from the shop link with a phone number and a birthday, and the vendor stamps that card at the counter and sees the count update. The Supabase stand-in now keeps state across requests (table functions, RPC handlers).

## [0.8.0] - 2026-12-02

### Added

- A customer can spend an earned reward at qkit checkout. "Use at qkit checkout" on a reward marks it redeemed and shows a single-use `LK-` code from qkit, with a copy button, in one transaction (migration `0073`, `customer_use_voucher_at_qkit`; a retry returns the same code, and a spent reward stays on /c as "qkit code issued" with a "Show code" button). Vendors set what the code is worth (percent or dollars off) in Profile under "qkit reward code". Free for every vendor. The code expires when the reward does, and the value takes at most two decimals. The customer card list (`customer_join`) now also lists each card's active rewards, which /c never showed before.

## [0.7.1] - 2026-12-02

### Fixed

- New push-provisioned vendors get a default stamp program named "Stamp card" instead of "Starter" (migration 0073), which read as the retired pricing tier. Existing programs keep their names.
- The Plan page links "Merqo account" to the Merqo dashboard, and the legacy "starter" entitlement tier is normalised to Pro instead of being rejected for loopkit.

## [0.7.0] - 2026-12-02

### Changed

- Updated `@merqo/ui` to v0.68.0. In the account menu, Text size is now a "Text size · 100%" submenu with a preset list (75% to 200%) under a new Preferences heading, replacing the inline A-/A+ buttons.
- Documented the shared storage and media-query helper move in the root and card-check component READMEs.

## [0.6.5] - 2026-12-02

### Changed

- Stamps earned from qkit orders are now Free. The dashboard qkit setting no longer asks for Pro, `saveQkitEarnConfigAction` no longer checks the plan, and migration `0072` drops the `is_pro` check from `qkit_earn_resolve_program`, so a free vendor's stamp program shows on every qkit order by default too. The program-count limit and other Pro features are unchanged. Migration `0072` must be applied to hosted staging and prod by hand.

## [0.6.4] - 2026-12-01

### Changed

- The visits trend, the Counter's last-program memory, the "Serve a customer" button and the retired-card notice now use the shared `useMediaQuery` and `readStored`/`writeStored` helpers from `@merqo/ui`. The last-program value is now stored as JSON, so a device with the old raw value uses the default program until the vendor next opens the Counter.

## [0.6.3] - 2026-12-01

### Changed

- The loopkit stamp now shows on every qkit order by default. Migration `0071` adds `qkit_earn_resolve_program`: a Pro vendor with no `qkit_earn_config` row offers its oldest active stamp program (free vendors still have to opt in, as before), an explicit `enabled = false` stays off, and `qkit_earn_offer` also returns `reward_label`, `stamps_goal` and `stamps_per_order`. The `/earn` claim uses the same resolution. The dashboard qkit setting shows as on by default for Pro vendors and says a stamp card shows on every qkit order. Saving the setting stays Pro-only.

## [0.6.2] - 2026-12-01

### Security

- cross-spawn is pinned to 7.1.2 via pnpm-workspace.yaml overrides to clear GHSA-ghv9-86vm-4v8m.

## [0.6.1] - 2026-12-01

### Changed

- Birthday picker, "Change number" and the scan buttons now use the shared Select and Button primitives with 44px touch targets. `/c` opened without a shop link now explains where to get one and links home.

## [0.6.0] - 2026-12-01

### Added

- Dashboard account menu has a "Text size" row (A-, 100%, A+) so vendors can scale dashboard text, stored per browser under `loopkit:scale:dashboard`. Moved `@merqo/ui` to 0.67.0 (commit `8d2da3ab`).

## [0.5.3] - 2026-12-01

### Changed

- Reduced-motion checks in `CardShell`, `ScratchCard`, `Wheel` and the setup preview animation use `@merqo/ui`'s `usePrefersReducedMotion`, so they follow live preference changes; the local `src/lib/reduced-motion.ts` is removed.
- Landing and dashboard footer uses `@merqo/ui`'s compact single-row layout with the "a Merqo kit" tagline and "© 2026 Merqo" copyright, matching qkit, paykit and printkit.
- Standards sweep: `bucketVisitsByDay` uses `@merqo/ui`'s `sgDayKey` and `visits-bars.tsx` imports `formatShortDate` from `@merqo/ui` directly, so `src/lib/format.ts` is gone. `src/lib/money.ts` now exposes `rewardCostCents`, built on the shared `dollarsToCents` (blank stays null, zero stays 0). The activity filters' select triggers no longer override the shared height, so they are 44px on coarse pointers. The gold health badge, activity icon chip and counter ready card keep their recipes: the first is `StatusBadge` config, the others are an icon chip, a card and text rather than badges.

- Moved `@merqo/ui` to 0.65.1 (commit `35444a3c`). Vendors signed in on the landing header now see Dashboard spaced evenly beside FAQ and About from the `sm` breakpoint up. `fetchPlanCatalog` now accepts only the flat Event Pass shape `{ price_cents, days }`, which the merqo plans API already serves. No kit source changed.

- Moved `@merqo/ui` to 0.65.0 (commit `bf2759d9`). The Pro card on `/dashboard/plan` shows the founders "X of 20 spots left" block (`FoundersSpots`) from merqo's `/api/plans` `founders` field. 0.65.0 removes `PricingLadder`'s `founders` prop and the `FoundersOffer` type; loopkit used neither, so nothing else changes.
- Moved `@merqo/ui` to 0.64.1 (commit `855c2fd4`). 0.64.0 adds the 2027 pricing exports (`PricingLadder`, tiers and the catalog parser); 0.64.1 makes `authErrorMessage` match rate-limit and network messages on word boundaries. No exports were removed. The `/dashboard/plan` ladder passes `notice="Charging starts 1 January 2027."` because 0.64.x no longer shows the pilot notice by default; the plan page test now asserts that notice.
- Adopted `@merqo/ui` 0.63 structure. Route `loading.tsx` files use the shared `ListSkeleton`, `StatTileSkeleton` and `DataTableSkeleton`. The plan page uses `PageHeader`. The counter's empty state and its two confirm dialogs, and the setup edit-impact dialog, use the shared `EmptyState` and `ConfirmDialog`; a failed redeem or recover now stays open with the error inline. Create-customer, create-referral and claim-stamp buttons use `AsyncSubmitButton`. The login and reset-password forms stay local (zod and React Hook Form validation, wordmark shell and reset-sent notice would change).
- Touch: setup preset chips and the overview programs' Edit and Serve links are 44px on coarse pointers; visit bars can be tapped to read a day's count, since a `title` never shows on touch.
- Added `--paper`, `--paper-foreground`, `--paper-muted` (light in both themes; muted holds 4.5:1 on paper), `--scrim`, `--scrim-foreground` and `--chart-1..5` tokens. The join poster, QR wells, scanner overlay, scratch-card highlights, stamp seal and wheel text use them instead of white/black utilities. Card-burst confetti and the program dots use gold, primary and chart tokens rather than status colours. Art tokens are renamed by material and ramp position instead of hex. `resolveArtColor` falls back to a literal colour, never a `var()` string.
- Moved `@merqo/ui` to 0.63.0 (commit `13c3d3f9`). Added a `--warning` token (light and dark; text on its 12% tint holds 4.5:1) and `--art-*` game-art tokens in `globals.css`. Cup, flame, scratch-card and wheel art now draw from tokens instead of hex, rgb and Tailwind palette literals, and the scratch canvas resolves tokens at draw time. The wheel's reward wedge uses `--success`, so it shifts slightly from emerald to the theme green. Status colours (activity, overview, setup program badge, game confetti, program avatars) use `success`/`warning`/`destructive` tokens and the shared `success`/`muted` Badge. Gold badges use the shared `gold` Badge variant and `src/lib/gold-badge.ts` is gone. `formatShortDate` is the shared SGT formatter (September now reads "Sep", not "Sept"). The join poster's grey text is now black at reduced opacity so it stays readable in dark mode on the fixed white sheet.

### Fixed

- Landing header Sign in link is now at least 44x44 for phone taps.

### Changed

- Repinned `@merqo/ui` to v0.62.1. The shared `/about` page now lists qkit as running in a pilot, loopkit, paykit and stockkit as In build, adds printkit, and drops the one-sign-in sentence. The shared footer logo and FAQ link and the header logo are at least 44px high for phone taps.
- Landing hero kicker now reads "loopkit · stamp cards for hawkers and small shops". The header Sign in link and Join the waitlist button and the hero Join the waitlist and How it works buttons are at least 44px high for phone taps.
- Landing redesigned to the shared Merqo public pattern: a hero stamp card that switches between just joined, mid-card and reward ready, a three-step scroll journey (watch, tap, come back) with a reduced-motion path, three FAQ rows and a closing call. Removed the Benefits grid, numbered HowItWorks list and the four-row FAQ.
- Repinned `@merqo/ui` to v0.61.1 and adopted its `formatMoney`, `formatDate` and `formatDateTime`; removed the local `formatSgd`, `formatSgtDate` and `formatSgtDateTime`. Reward costs on the dashboard Overview now read "S$33.00" instead of "$33.00", and amounts of S$1,000 or more get thousands separators. An invalid date now renders "-" instead of "Invalid Date". The admin activity log uses the table's default SGT timestamp.

## [0.5.2] - 2026-11-23

### Fixed

- The landing nav account label now shows the same stall name as the dashboard (the shared `merqo.vendor_profile` stall name) instead of the signed-in user's full name; if that read fails it falls back to the auth user name.
- The landing nav no longer crowds the screen edge at 375px: the About and FAQ links are hidden below the `sm` breakpoint, leaving the logo with Sign in (signed out) or Dashboard and the account avatar (signed in).
- Signed-in vendors on the landing and About pages can now sign out: the nav shows a Dashboard link and the avatar account menu (Get help, Feedback, Theme, Sign out) instead of a lone Dashboard button.

### Changed

- Repinned `@merqo/ui` to v0.60.0 (commit `d9ba206c`): the Terms "Fees and billing" section changed and the legal version date was bumped, so signed-in vendors re-accept on next sign-in.
- The landing nav at 375px now has a burger menu holding About and FAQ next to the logo and the call to action, instead of hiding them. Repinned `@merqo/ui` to v0.59.1 (commit `94eb4548`).
- The terms, privacy and accept-terms pages now use `@merqo/ui`'s `LegalPage` / `legalPageMetadata` and `AcceptTermsPage`. Each page gets a loopkit wordmark linking home and a proper title; the accept page keeps its sanitised `next` and runs no legal gate. A small `LegalPageClient` wrapper keeps `LegalPage` out of Server Components, which 500 on 0.57.0. The local `accept-form.tsx` is removed.
- Repinned `@merqo/ui` to v0.58.0 (commit `716824ed`). The dashboard account menu trigger now shows the stall name through the shared `accountLabel` fallback chain, so it matches the landing nav; the "Your stall" placeholder is gone.
- Repinned `@merqo/ui` to v0.57.0 (commit `b496faa6`) and mounted `AppLinkProvider` with `next/link` in `Providers`. Client exports (dashboard nav, landing account menu, auth forms) navigate client-side without a `LinkComponent` prop; the redundant props were removed.

- Repinned `@merqo/ui` to v0.56.0 (commit `9705d396`) and moved the landing and About account menu onto the shared `LandingAccountNav` and `toNavUser`. The menu now includes Switch products, and feedback is sent as vendor NPS.
- Bumped `@merqo/ui` from v0.54.0 to v0.54.1 (commit `272bf23c`). The legal gate no longer caches failed legal-status calls and retries idempotent Supabase and merqo calls once on dropped connections, fixing the sign-in `/legal/accept` loop.
- Adopted `@merqo/ui` `AuthShell` (login, reset password, MFA), `AdminShell` (admin header and tabs, replacing `admin-nav.tsx` with a small `admin-frame.tsx` client wrapper), `SearchField` (customer search, now with a clear button), `CopyButton` (shop link) and `AsyncSubmitButton` (login and reset-password submit). Admin sign-out is now an icon-only 44px target on phones.
- Bumped `@merqo/ui` from v0.51.0 to v0.54.0 (commit `378bd898`). Added a `--success` theme token (emerald) for `DeltaPill`.
- Landing: Benefits is a plain list and How it works a single-column numbered sequence instead of two identical icon rows; "Zero friction" now reads "Customers need no app or card"; the stamp card is labelled "Sample" and uses `rounded-lg`; the hero entrance animation is removed; the fixed two-colour background wash is removed on public pages (`/`, `/about`, `/faq`, public legal, `/earn`, `/c`) only and stays on dashboard, setup, auth and admin screens.

### Added

- `DESIGN.md` drops its stale Open note about `StampCard`; the card is `rounded-lg`, bordered, with no shadow.
- `DESIGN.md` records loopkit's own public-page values and links the shared rules in `@merqo/ui`.
- Signup and the reset-password form now name the rule a weak password failed (length, character mix or a known breach), taken from the server response, and show a tap "Password requirements" hint next to the password field. Other errors keep their existing copy.
- A public `/faq` page built on `@merqo/ui`'s `FaqPage`: ten answers in three groups, JSON-LD for search, no claim that loopkit is live. The nav's FAQ link now goes there at every screen width, so it works by touch on phones.
- `/auth/confirm` and `/auth/confirm/verify` for own-domain email links: the page shows a Continue button (a GET never consumes the token) and the POST verifies it, landing on `/dashboard` or `/reset-password` for recovery. A bad or expired link goes to `/login?error=link`, which now shows "That link is invalid or has expired. Request a new one." `/auth/callback` and every `redirectTo` are unchanged.

### Changed

- The landing stamp card no longer carries a shadow; its border keeps it separate from the page.
- Moved `@merqo/ui` to v0.51.0 (from v0.50.1) and passed its new `faqHref` to the footer, so every page, including the dashboard, links to `/faq` after About.
- Moved `@merqo/ui` to v0.50.1 (from v0.50.0): footer links get a 44px minimum touch height and a visible focus ring at every width, and the footer reserves bottom padding so the fixed Back to top button no longer covers links.
- Bumped `@merqo/ui` to v0.50.0 for `FaqPage`.
- The program-limit error from the setup server action now reads "More programs are not available yet.", matching the new-program page.
- Re-wrapped two READMEs and added a test that `/auth/confirm` routes get a CSP nonce. No behaviour change.
- Bump `@merqo/ui` to v0.49.1 (commit `016f59f`) for the shared auth confirm components.
- Locked features now say they are not available yet instead of "not on your plan", and the new-program and qkit earn cards show plain "not available yet" lines with no link to the plan page (paid loopkit features are not on any plan a vendor can currently get). Who is locked is unchanged.
- The plan page highlights Pro and sends the kit bearer credential when fetching merqo's plan catalog, falling back to the unavailable line when the credential is missing.
- Plan-limit copy no longer tells vendors to upgrade or pay. Errors and notes say what the plan includes (for example "Your plan includes 1 program."), and the lock pills on the new-program and qkit earn cards read "See plans". Behaviour is unchanged.
- Bump `@merqo/ui` to v0.46.0 (commit `5ebd889`): the plan page price ladder now shows a notice that Merqo is free during the pilot.
- Moved to `@merqo/ui` v0.45.1 (commit `6bd6bd7`). The root `error.tsx`, `not-found.tsx` and `global-error.tsx` now render the shared `ErrorPage`, `NotFound` and `GlobalError`, passing the existing copy as props. Visible differences:
  - The root error page shows a "Reference: <digest>" line when Next supplies a digest, and its "Try again" button is full width.
  - The 404 page shows "404" as the large code instead of the "Error 404" eyebrow.
  - The global error page loses its "Something went wrong" eyebrow (the shared `GlobalError` has no eyebrow prop); `error.tsx` keeps it. It also has no wordmark slot (the old page showed none), and now uses inline literal light-token colours, a 0.75rem button radius and a system font stack instead of theme classes.
- The local alert dialog, popover, toggle and toggle group are replaced by the `@merqo/ui/primitives` versions. Toggles are at least 44px tall and 44px wide on coarse pointers. Outline toggle groups (setup form, setup points fields) now get `shadow-xs`, because the shared root uses `data-[spacing=0]` where the local file had a selector that never matched.
- The admin MFA form and the landing wordmark now use `@merqo/ui`'s shared `MfaForm` and `Wordmark`; the local files are thin wrappers. Behaviour and error copy are unchanged. Shared-form differences: pasted text is reduced to six digits and non-digits are stripped as typed; the input gains `pattern="[0-9]*"`, a placeholder, `name="code"` and `aria-invalid`/`aria-describedby`; the input and button are disabled while pending, duplicate taps are ignored and the button reads "Verifying"; the error clears on edit; thrown errors are shown with the fixed copy; the QR renders only for `data:image/` sources.
- AGENTS.md now says database types in `src/lib/db-types/` are updated by hand after a migration, not regenerated.
- The `/supabase-migrate` skill no longer tells anyone to run `supabase gen types ... > src/lib/types.ts`, which would overwrite the barrel; it now points at hand edits in `src/lib/db-types/`.
- docs/CONSTITUTION.md no longer says to regenerate `src/lib/types.ts` after a migration; it now says to update `src/lib/db-types/` by hand.

### Security

- `next` and `eslint-config-next` 16.4.2 -> 16.4.6, fixing GHSA-mfr8-8qww-v76h (information disclosure across root params via `use cache` and `unstable_cache`; fixed in 16.4.5).

## [0.5.1] - 2026-11-11

### Changed

- Re-pinned `@merqo/ui` to v0.44.2: the terms, privacy policy, pilot agreement and About text now describe Merqo as a personal software project with charging and incorporation conditional. Terms and privacy version 2026-11-10 makes signed-in vendors re-accept on next sign-in.

## [0.5.0] - 2026-11-10

### Added

- Loading skeletons for the two-step sign-in page and the `/setup` routes, so they no longer show a blank screen while the page loads.

### Changed

- Adopted more shared `@merqo/ui` pieces and enabled `merqoNoLocalCopies()` in `eslint.config.mjs`. Deleted the local `action-result`, `theme-props`, `use-async-action`, `Badge` and `ProLock` copies and repointed their imports to `@merqo/ui`, `/kit-api`, `/next` and `/primitives`. `ProLock` callers now pass `href="/dashboard/plan"`, and gold badges use `className="bg-gold text-gold-foreground"` because the shared badge has no gold variant. `src/lib/brand-icon.tsx` became `src/lib/brand.ts`, a thin `loopkitIcon` wrapper over the shared `brandIcon`. The Supabase clients, session middleware, rate limiter, legal gate and `needsNonce` are now thin wrappers over the shared pieces, still bound to the `loopkit` schema, this kit's env vars and its `check_rate_limit` RPC. Deliberate vendor-visible changes: the `ProLock` pill is now 44px tall (touch target); `clientIp` returns null for a non-IP header value and no longer falls through to `x-real-ip` when `x-vercel-forwarded-for` is present but invalid; the `/login` redirect now carries the refreshed session cookies; `createServiceClient` throws a named error when `SUPABASE_SECRET_KEY` is missing; the rate-limit error log carries only the error name, not the store message. Gold badges share one `GOLD_BADGE` class constant in `src/lib/gold-badge.ts`, which also keeps the gold hover on link badges.
- Moved to `@merqo/ui` 0.44.1 and replaced the local `button`, `card`, `checkbox`, `input`, `label`, `select` and `switch` primitives with `@merqo/ui/primitives`; `cn` now comes from there too. Button, input and select radii follow the shared `rounded-md`, and every control reaches 44px on coarse pointers through the shared classes. The local `badge` stays because it carries the `gold` variant the shared one lacks. Dropped the direct `clsx` and `tailwind-merge` dependencies.

### Removed

- Dead code found by knip 6.44.2: the unused `avatar`, `dropdown-menu` and `table` UI primitives, `PopoverAnchor`, the unused `wheelStrategy`/`scratchStrategy` and `EntitlementPayload` exports, `MS_PER_HOUR`, and the unused `@eslint/eslintrc` and `@tailwindcss/typography` dev dependencies. Symbols only used inside their own file are no longer exported. Added a minimal `knip.json`.

### Fixed

- Test-only LIKE emulator now escapes backslashes (CodeQL incomplete string escaping).

## [0.4.2] - 2026-11-10

### Changed

- The vendor customers list now loads 50 customers at a time with Next page and Back to first page links that keep your search. The default view (All, most recent) stays paged. Picking a segment other than All, or the Away or Progress sort, reads every matching customer so results are not limited to one page, and shows no paging links. Segment counts always cover every customer matching your search.
- Phone search treats `%`, `_` and `\` as plain characters on the customers and program card lists.
- Engine visit and progress logic dispatches through one typed registry of mechanics instead of two parallel switches.
- Re-pinned `@merqo/ui` to v0.44.0: new legal text (terms and privacy version 2026-11-08), so vendors are asked to re-accept the terms on next sign-in.

## [0.4.1] - 2026-11-06

### Added

- Loading skeletons for the activity, stats, counter, plan, profile, redeem-voucher and customer-detail pages, so navigating between dashboard pages no longer shows a blank frame. Each is announced to screen readers as a busy status.

### Changed

- `@merqo/ui` pinned to v0.42.1 (commit `53ec5ba`). Local `PageHeader`, `EmptyState`, admin `Stat`, the dashboard nav `TierBadge` and the base strip stat tile are replaced by the shared `PageHeader`, `EmptyState`, `StatCard` and `TierChip`; the plain confirm dialogs (redeem, forget saved card, deactivate program, remove card, opt-out, points reward, new card) use the shared `ConfirmDialog`, which shows a failure inside the dialog instead of a toast and keeps it open. The free-tier nav chip now uses the shared muted tone instead of gold, page titles use the shared tighter `leading-none`, and the points-reward dialog copy gains a missing comma. v0.42.1 moves Radix and next-themes to peer dependencies, which fixes the install-time `prepare` type error.
- Internal: the six files over the 500-line lint baseline are split by responsibility (`flame-layers`, `scratch-card`, `stats`, `types`, the dashboard actions and the card-check actions), the baseline lint override is removed, and `checkStatusAction` is under the complexity and function-length limits. Server actions now live in `stamp-actions.ts`, `lookup-actions.ts`, `redeem-actions.ts` and `settings-actions.ts` (dashboard) and `check-status-action.ts`, `card-actions.ts` and `consent-actions.ts` (card-check). `Database` types are maintained under `src/lib/db-types/`.
- Setup: the query modes on `/setup` are now real routes, `/setup` (programs list), `/setup/new`, and `/setup/[programId]/{edit,migrate,prep,schedule}`, each with its own title. Old `/setup?edit=` style links redirect. Setup copy drops em dashes, emoji and "Couldn't".
- Copy sweep: emoji removed from celebration, wheel and redeemed messages; error copy spells out "could not" and "do not"; empty table cells read "Not set"; the shop QR is called the "join code" in the dashboard and customer lists. Every dashboard and admin page now sets its own browser title, and the redeem-voucher page has a heading.
- Landing: tests now pin the "In build" badge and the "Join the waitlist" CTA shared by the hero and nav. loopkit is in build and not yet live with vendors.
- Release flow: PRs merge into `staging`, which Vercel deploys to `loopkit-staging.merqo.io` through its git integration, then `staging` is promoted to `main` with a merge commit. CI also runs on pushes to `staging`, `vercel.json` enables git deploys for `staging`, and the `staging sync` workflow no longer calls a Vercel deploy hook (`VERCEL_STAGING_DEPLOY_HOOK` is unused).
- Admin pages now share the dashboard's container width and padding, use the shared page header on every screen, including the vendors and program detail screens, show stat tiles in the dashboard's style, and use the shared empty state for empty lists. Each admin route also has a loading skeleton.
- Sign-in, sign-up and password-reset errors now show inline (announced as alerts, with the missing-email case attached to the email field) instead of only as toasts. Browser titles use a `loopkit | <page>` template, and the error, not-found and global-error pages use theme tokens with plainer copy.
- Shared UI: touch devices get 44px minimum controls and a `.tap-area` utility, inputs are 16px text with a 12px radius, buttons use an 8px radius, `FormCard` is a flat paper surface with a 2px printed bottom edge instead of a blurred shadow, and `text-2xs` / `text-xs-plus` tokens replace ad-hoc 10px and 0.65rem sizes.
- Customer pages: `/c` and `/earn` now share one `CustomerShell` (wordmark, width, header). `/earn` gains a "Claim your stamp" heading and clearer copy ("This link is incomplete. Ask the shop for a new one.", "Card code"); `/c` titles the page with the shop name and shows "Not you? Change number". Forgetting a saved card on this browser now asks for confirmation first.
- Dashboard navigation: the top nav is Counter, Customers, Activity, Stats (the logo goes to the dashboard). Referrals is now a link strip under Customers at `/dashboard/customers/referrals`; Settings is merged into Profile and Programs moved into the account menu. The old `/dashboard/referrals` and `/dashboard/settings` URLs redirect. The Pro chip uses theme colours, Profile keeps a single primary button, and the onboarding tour starts at the Counter.
- Counter: controls meet the 44px touch target (the served-strip Undo uses the shared xs hit area), the page has a "Counter" title, the primary action reads "Serve a customer", the shop join poster URL is readable, and toasts and labels drop emoji, "Could not" replaces "Couldn't", and "Join code" replaces "QR" wording.
- Internal: the AI harness follows templateCentral 7.2.2. `block-no-verify.sh` judges a strict `&&` chain only by the directories git runs in, `session-context.sh` no longer prints `AGENTS.md`, `engines.node` is `>=24.22.1` with CI pinned to `24.22.1`, and `security.yml` runs the fail-closed `.claude/deps-gate.sh` (expiring suppressions only in `.claude/dep-audit-allow.txt`).

### Added

- `PageHeader` and `EmptyState` components. Dashboard pages (home, Counter, Customers, customer detail, cohort lists, Activity, Stats) and the admin page header now share one header (eyebrow, display-font title, muted line, optional action) and dashed empty states with a next step.

- `/dashboard/plan` renders the shared `PricingLadder` from merqo's `/api/plans` catalog (server-side fetch, calm fallback line when unavailable); `@merqo/ui` bumped to v0.39.0. loopkit stores no plan prices, and the local feature table and its `--color-status-ready` override are gone.
- `POST /api/merqo/entitlement` receives merqo's pushed subscription entitlement (bearer `MERQO_PROVISION_SECRET`) and stores it in the new `loopkit.vendor_entitlements` cache. Pushes older than the stored `issued_at` are ignored. Migrations `0066` to `0070`.

### Changed

- Tier labels in the dashboard nav badge and admin vendors table (client components) now come from `@merqo/ui`'s shared `tierLabel`; the server-rendered `/dashboard/plan` uses a local Free / Starter / Pro map because that helper is client-only. Tiers read Free / Starter / Pro like the other kits. `@merqo/ui` pinned to v0.41.0 (commit `e641d60`). Stored tier values are unchanged.

### Removed

- `loopkit.vendor_pro` and `loopkit.pricing`, the admin pricing form, the admin Pro toggle, the upgrade-request inbox and the vendor upgrade request button (`loopkit.upgrade_requests` is dropped too). Plans and pricing are managed in merqo.

### Changed

- Stats tiles are grouped into Customers, Visits and Rewards with plainer labels ("Came back", "Rewards expired unclaimed") and monospaced numbers. The dashboard content area uses `py-7` padding.
- Pro is now a cache of merqo's entitlement: `isPro()` and `loopkit.is_pro` read `vendor_entitlements` (paid and not past `valid_until`, so a lapse applies without a new push). Existing `vendor_pro` rows are carried over as paid with no expiry. `vendor-status`, `vendor-activity` and `vendor-provision` report the plan from the cache.
- The plan page shows no price and points vendors to their Merqo account to change plan.
- Vercel deploys only `main` (`git.deploymentEnabled` in `vercel.json`). Pull request branches no longer get preview deployments, which kept hitting the merqo-io Hobby team's daily deployment cap. CI's build job still builds every PR; to preview a branch on demand, deploy it with the `vercel` CLI or temporarily allow the branch in `vercel.json`.
- The staging sync workflow pushes to `staging` with the merqo-staging-sync GitHub App token instead of the default `GITHUB_TOKEN`, since a ruleset limits `staging` pushes to that app. The job's own token drops to read only.

### Fixed

- `setup-form.dom.test.tsx` timeout raised to 20s so it no longer flakes at the 5s default when suites run in parallel under load.
- `block-no-verify.sh` no longer blocks commits made from a git worktree on a feature branch: Windows drive-letter paths (`C:\...`, `C:/...`) in the hook cwd, `cd` and `git -C` targets are normalised for Git Bash, and quoted paths containing spaces stay one token. Regression test: `bash .claude/hooks/block-no-verify.test.sh`.

## [0.4.0] - 2026-11-03

### Security

- PDPA retention (migration `0065`): two daily pg_cron jobs. `loopkit_purge_inactive_customers` (03:40 UTC) deletes every row held for a vendor and phone (customer, cards, stamp events, vouchers, marketing consents, earn events, referral host and guest rows) once its last activity is older than 24 months (a pair holding an unexpired active voucher, or a recent referral host or credit, is kept). `loopkit_purge_feedback` (03:45 UTC) deletes feedback older than 24 months. Periods are defaults for the owner to confirm and the privacy copy to state.
- Customers can delete their own data at a shop from the card view ("Delete my data at this shop", two-step confirm). The card token is the proof (`loopkit.customer_erase`, service role only), the action is rate limited, failures share one message, and the saved card cookie is cleared on success. Only that shop's data is removed.

## [0.3.0] - 2026-11-02

### Changed

- The public landing is honest about readiness: an "In build" badge with "Built, not yet tried with vendors.", every signup CTA reads "Join the waitlist" and links to the merqo waitlist, and pricing copy is the single pilot line (free during the pilot, at least 30 days' notice before any charge). The FAQ no longer claims rewards happen automatically or quotes setup times, and the landing has a DOM guard test for price, em dash and banned words.
- The public `/c` card page no longer uses em dashes (retired-card notice, points redemption toast); the guard test covers both components and the layout description.
- `@merqo/ui` pinned to v0.36.0.

### Security

- `checkStatusAction` and `claimEarnAction` are rate limited per client IP (30 per minute, read from `x-vercel-forwarded-for` then `x-real-ip`, skipped if neither is set), per phone and IP pair (5 per minute per action) and per phone (20 per minute per action); keys hold SHA-256 digests, not raw phones or IPs. The limiter is a Postgres fixed-window counter (`loopkit.check_rate_limit`, service role only, migration `0064`) and fails closed with a "try again" message if it errors.
- A referral host earns at most 5 new guest credits per rolling 24 hours, enforced in `vendor_join_referred` under the host row lock (migration `0064`).
- Joining with an unknown or already registered phone now fails with one message, so the response no longer hints that a number is registered.

## [0.2.1] - 2026-10-29

### Security

- `qkit_earn_events` now has row level security on (it had none). It has no policies: only the security definer earn functions and the service role use it, and no client role has a grant.

### Changed

- Every foreign key column in the `loopkit` schema has an index (migration `0063`). New pgTAP test covers those indexes, RLS on every table, `vendor_pro` and `pricing` reads, and no client access to `qkit_earn_events`.

## [0.2.0] - 2026-10-24

### Security

- Nonce-based CSP (`script-src` without `unsafe-inline`) on per-request routes (`/dashboard`, `/admin`, `/mfa`, `/c`, `/earn`, `/setup`, `/auth`, `/login`, `/reset-password`, `/legal/accept`), set in `proxy.ts` from `@merqo/ui/security`. Static pages get the static policy from the same builder. Loopkit had no script policy before; every page now gets `default-src 'self'` with Supabase and Google avatar origins allowed. The `@merqo/ui` pin moves to v0.35.0.
- `X-Robots-Tag: noindex, nofollow` and a disallow-all `robots.txt` on every non-production deployment.
- Admin pages and actions now require a verified TOTP second factor (`aal2`); a password-only admin session is redirected to the new `/mfa` page.
- Duplicate host-only auth cookies are cleared on every request instead of once behind a marker (a re-created duplicate sent vendors to /login).
- The CSP allows the Vercel toolbar origin outside production. In the nonce policy the toolbar script itself stays blocked (`strict-dynamic` ignores host allow-lists), so turn the toolbar off for preview in Vercel.
- `POST /api/tour-seen` refuses a request whose `Sec-Fetch-Site` is not `same-origin` (or whose `Origin` differs when that header is absent).
- Zod parsing for the auth callback query, the legal-accept redirect and the consent-withdrawal phone field.
- `no-restricted-imports` keeps the service-role client to `src/lib` and `src/app/api`; every other import states why.
- Each `dangerouslySetInnerHTML` site is annotated: all are `qrSvg()` output over a server-minted token or link.

### Fixed

- qkit's "Earn a stamp" link never showed: it called `/api/merqo/qkit-earn-config` with qkit's metrics secret, but loopkit checks its own and the per-kit secrets differ. New `loopkit.qkit_earn_offer(uuid)` (migration `0062`, service role only) answers it, and the route is removed.

### Added

- CSP e2e spec and a signed-in render smoke (against a small Supabase stand-in, so it sees empty data); CI e2e serves the production build.
- `docs/security/2026-10-24-data-inventory.md`.

## [0.1.2] - 2026-10-24

### Changed

- Lint config now consumes the shared `@merqo/ui/eslint` preset (`@merqo/ui` v0.35.0): comment and directive hygiene, size and complexity limits, and a ban on colour literals and the em dash in `src`. `eslint-plugin-sonarjs` 4.2.2 and `@eslint-community/eslint-plugin-eslint-comments` 4.8.1 pinned. `eslint.config.test.ts` asserts the key rules resolve to `error`. Files over the size or complexity limits are listed in two baseline blocks, shrunk by the split-long-files task.
- Mechanic art colours (cup, flame, scratch card, wheel, stamp, setup defaults) moved to `src/lib/tokens/mechanic-art.ts` with identical values; a DOM test checks the rendered colours. No visual change.
- Five functions take a grouped argument instead of five or more positional ones; the vendor-activity route and the login confirmation screen were split into helpers. No behaviour change.
- Em dashes removed from user-facing copy.

## [0.1.1] - 2026-10-24

### Security

- `zod` 3.25.76 to 4.6.6 (GHSA-mrhx-c7xc-m3w5, memory exhaustion on oversized constrained collections). `z.string().uuid()` and `z.string().email()` became `z.uuid()` and `z.email()`; test fixture UUIDs are now RFC-valid because Zod 4 checks the version and variant. An override pins any transitive `zod` below 4.6.6. `@hookform/resolvers` 3.10.0 to 5.2.2 for Zod 4 support.

- Dev tooling advisories: `vitest` and `@vitest/coverage-v8` to `4.1.12` (`@vitest/mocker` GHSA-qxg6-89mg-rqv8, GHSA-xp26-3454-mjgp), `vite` pinned as a direct dev dependency at the first patched version of its major (GHSA-587h-7wmj-h5pm and five more), `undici` override raised to `>=7.30.1`, `fast-uri` override raised to `>=4.2.3`. `@supabase/supabase-js` is now an exact pin instead of a caret range.

- `next` and `eslint-config-next` 16.3.8 to 16.4.2. next `>=16.0.0 <=16.4.0` has two critical unauthenticated remote code execution advisories, GHSA-2464-fhr4-w9xw (Image Optimization API with SVG files) and GHSA-673q-mjm6-r5xr (`use cache` functions returning typed arrays), and a high Server Actions denial of service, GHSA-p3m5-59mp-jv5r. They failed the dependency-audit job on every open PR. `pnpm audit --prod --audit-level=high` is clean again.

### Added

- Customers can now opt in to offers by message. `/c` and `/earn` show an unticked checkbox whose wording names the shop, SMS, WhatsApp and Telegram, and the phone number. The stored wording is always the exact text the customer saw: the form posts the shop name it showed, and nothing is stored if that name no longer matches the shop. Each opt-in is stored with its wording version and text, its source and a timestamp in the new append-only `loopkit.marketing_consents` log (migration `0061`, not yet applied to prod). Customers can turn offers off or back on from their `/c` card view. A vendor can record an opt-out a customer asks for in person on the customer detail page, but can never record an opt-in. Every withdrawal takes effect immediately. Cashier enrolment at the counter records no consent; it tells the cashier to point the customer to the shop QR. No message is sent anywhere yet. Do Not Call Registry checks are deferred until an SMS, voice or fax send exists.
- Staging: Vercel `Preview` deployments use the shared staging Supabase project, and the `staging` branch is served at `loopkit-staging.merqo.io`. `docs/DEPLOY.md` gains a Staging section (loopkit's `Preview` values, Deployment Protection off, the staging-first gate for PRs that add a migration). New `scripts/staging-migrate.sh` loads migrations into staging with psql (the kits share one migration history table with overlapping version numbers, so `supabase db push` cannot). The `staging sync` workflow keeps `staging` on `main` and triggers the Vercel deploy hook. Full setup: merqo's `docs/STAGING.md`.
- The dashboard now ends every page with the family footer (no sign-in link, hidden in print), matching stockkit, printkit and paykit.
- The `/earn` claim form now tells the customer why their phone number and name are collected and links to the Privacy Policy, using the shared `DataCollectionNotice` from `@merqo/ui`. Display only; no consent is recorded, and no SMS, voice or fax marketing exists here, so the Do Not Call Registry does not apply.

### Changed

- Shared-UI parity: the admin program health chip (list and detail) uses `@merqo/ui`'s `StatusBadge` instead of a local `Badge` variant, the admin program detail back link uses `BackButton`, and the setup reward-cost and points-to-cash dollar fields use `MoneyInput` (shown with two decimals once you leave the field; posted field names and values are unchanged apart from that formatting). The vendor Tier and program-type `Badge`s stay: they are labels, not triage status.
- Pin `@merqo/ui` to commit `2e8744e6184c2b44e3e2b903736bede8bdbc5967` (tag `v0.34.0`) with matching build permission. Adds `DataCollectionNotice` and its `phoneOptional` prop (not used here: the `/earn` phone field is required).
- Internal: the AI harness follows templateCentral 6.0.4. Hook commands no
  longer depend on the shell's current directory, the end-of-turn test run
  is skipped when nothing changed, the guard against skipping git hooks
  closes six gaps and reads the branch of the directory a command runs in
  (so commits from a git worktree are not blocked by the main checkout's
  branch), and the pull-request doc gates fail when the base branch is
  missing. See the dated entry in `AGENTS.md`.
- Pin `@merqo/ui` to commit `9b202ba529dfd8fecbcbb9a2cc9f37efba4bd7d4` (tag `v0.32.3`) with matching build permission. Long info tooltips now wrap inside the screen instead of staying on one line that runs off a phone, and tests that import `@merqo/ui` no longer load about 3,400 Simple Icons modules. No tooltip here was long enough to run off the screen.
- Pin `@merqo/ui` to commit `a8063218e5954bef35242550070606628d79375a` (tag `v0.32.2`) with matching build permission. Every info icon now takes taps through a transparent 44px touch area on touch devices; the icon is drawn as before and nothing moves. Here that covers the overview strip and the setup form hints, which were 16px targets.
- Drop the leftover `allowBuilds` placeholder entry for the previous `@merqo/ui` commit, so build permission names only the pinned source URL.
- Pin `@merqo/ui` to commit `cb9dd39ab56d6bc2030d30edb7474ee8ebf60820` (tag `v0.32.1`) with matching build permission. From this revision, `Section` title tooltips and default-mode `InfoTooltip`s open on a tap as well as on hover and keyboard focus. Nothing changes for vendors here: every info icon already opens on a tap.
- Split setup mechanic fields and Counter state into feature-local modules; reuse progress visuals, reduced-motion snapshots, settings form chrome, visit bars and customer search controls while preserving loyalty and recovery contracts.
- Reuse shared StatTile typography slots and local admin headers; document component ownership and pin the tested shared UI package.

- Pin shared UI to audited commit `989d934c1cc8d957ff383934debf8ef083b6b6a4` with matching build permissions.
- Qualify referral and points-offset RPC columns in forward migration `0060`, fixing output-parameter naming conflicts exposed by database CI without changing grants or locking.

- Remove an exact duplicate plant-redemption SQL fixture; the canonical twelve-case parity fixture remains.

- The repository moved from the `cljiahao` GitHub account to the `merqo-io` organization. `@merqo/ui` now installs from `github:merqo-io/merqo-ui` at the same tag, with the lockfile and tarball URLs updated to match.
- The `secret scan (gitleaks)` CI job runs the pinned gitleaks release binary, verified against the release checksum, instead of `gitleaks-action`. The action is free only for personal-account repos and needs a paid license on organization-owned ones, so every run failed after the move to `merqo-io`. It scans the PR commits, or the pushed range on `main`.
- Bumped `@merqo/ui` to `v0.32.0`, which adds `ImageUploader`'s
  `deferUpload` mode and `commitPendingImages` (upload an image only when
  its form is saved). Nothing here adopts it: this app's only uploader is
  the profile icon, which saves the moment an image is picked, so upload on
  pick is already upload on save.

### Security

- Make the local loyalty demo seed refuse vendors with existing programs instead of deleting their progress, and generate card IDs per run. Database validation remains pending.

- Prepare migration0059 to retire authenticated inserts into the unused local feedback table while retaining its history and service maintenance access; current feedback continues through the shared Merqo RPC. Database validation remains pending.

- Bind administrative Pro grants to the matching pending upgrade request, reject mismatched or resolved requests before writes, and audit successful grants even if clearing the request later fails.
- Prepare atomic non-stamp referral credits with snapshot comparison, bounded server retries and recovery of pending credits, preventing concurrent guest visits from overwriting each other. Migration0049 awaits database validation.
- Prepare migration0048 to constrain reward RPC authorization, reject forged earn state and cross-vendor program references, and preserve threshold vouchers and birthday bonuses through private internal helpers; database validation and deployment remain outstanding.
- The public `vendor-images` bucket had no size or MIME limit, so the
  browser-side resize in `ImageUploader` was its only guard. A direct storage
  call with a vendor JWT could upload an arbitrarily large file, or a
  non-image such as HTML that the public bucket would then serve. Migration
  `0047` sets 5 MB and JPEG/PNG/WebP only, matching the sibling kits' image
  buckets, pinned by two new pgTAP assertions.
- Bumped `next` to `16.3.4` (`eslint-config-next` to match), which pulls
  `sharp` to `0.35.4`. Clears two critical Next.js RCE advisories
  (GHSA-p293-qw3h-jr36 on Windows-hosted servers, GHSA-2xp9-vwfh-vxw4 in the
  image-optimization AVIF path) and a high `sharp`/libheif advisory.
- Dropped `output: "standalone"` from `next.config.ts`. loopkit deploys only
  to Vercel, which does its own function bundling and does not use the
  standalone output. Under `next` 16.3.x that config also made Vercel's
  build finalizer look for a server trace file it no longer writes there.
- Bumped `vitest` and `@vitest/coverage-v8` to `4.1.11` (from `3.2.6`).
  Clears GHSA-82fw-gwwq-j7x9 (`@vitest/mocker` path traversal / arbitrary
  file read, patched only in `4.1.11`). Also `fast-uri` to `4.1.4` and the
  `qs` override to `>=6.16.0`, clearing four high and two moderate advisories
  that reach in through `@stryker-mutator`. The dependency audit is now
  clean at every level. No test or config changes were needed for vitest 4.
- Upgraded `next` `16.2.10` → `16.2.11`, resolving all 7 Next.js advisories
  (cache-confusion of response bodies x2, unbounded Server Action payload
  in Edge runtime, image-optimization SVG DoS, unauthenticated Server
  Function endpoint disclosure, and 2 more) that CI's `dependency audit
(pnpm)` job had been flagging on every PR this cycle — this was the one
  actually in the production dependency graph (`--prod` scope), everything
  else audit had flagged was dev-tooling-only.
- Force-patched (via `pnpm-workspace.yaml`'s existing `overrides:`
  convention) `postcss` (path traversal via `sourceMappingURL`,
  GHSA-r28c-9q8g-f849 — supersedes an earlier, narrower postcss entry),
  `fast-uri` (host confusion via a literal backslash authority delimiter,
  GHSA-v2hh-gcrm-f6hx, dev-only via stryker), and `brace-expansion`
  (exponential-time expansion DoS, GHSA-3jxr-9vmj-r5cp, dev-only via
  eslint/vitest-coverage/stryker's respective internal `minimatch`
  chains) — see the workspace file's own comment for the one residual,
  intentionally-unfixed `brace-expansion` advisory (a second, unrelated
  bug with no patched release on the old `minimatch@3.1.5` chain's 1.x
  line; forcing it past 1.x breaks eslint outright). All residual findings
  are devDependency-only, which CI's audit step already treats as
  informational, not a hard gate.

### Fixed

- `@merqo/ui` pinned to v0.34.2. Signing out from the dashboard's account menu no longer flashes "NEXT_REDIRECT" error text under the Sign out item: the shared menu now treats the sign-out action's `redirect("/login")` as navigation and keeps reading "Signing out…".
- `@merqo/ui` pinned to v0.34.1. Its `BackButton` dropped its button styling without a `LinkComponent`, so the counter, profile and redeem-voucher pages' "Back to dashboard" button showed the arrow stacked above the label.
- Improve small brand-text and input-boundary contrast in both themes while preserving primary button fills and decorative separators.

- Replacing or removing a profile icon no longer leaves the old image in storage.
  `ImageUploader` names every upload randomly and nothing ever deleted the object
  it replaced, so each change orphaned one file. The save handler now deletes the
  previous avatar after a successful save, and deletes the fresh upload after a
  failed one, via a new best-effort `removeReplacedAvatar` in
  `src/lib/image-upload-adapter.ts`. It checks all three public avatar buckets,
  since all five apps share one signed-in user and one `avatar_url`, and ignores
  OAuth provider pictures. A failed save also now restores the previous avatar
  instead of showing one that was never saved.
- Bumped `@merqo/ui` to `v0.31.4`, which adds `storagePathFromPublicUrl`.
- Bumped `@merqo/ui` to `v0.31.3`: where a browser cannot encode WebP,
  `canvas.toBlob` silently returns a PNG, which `resizeToWebp` had
  mislabelled `image/webp`. It now falls back to JPEG, so profile images on
  such browsers are no longer stored as oversized, mislabelled PNGs.
- `resizeToWebp` on a filename with no dot returned the whole name as the
  extension (a file called `photo` gave `ext: "photo"`). Fixed upstream in
  v0.31.1 and picked up here.
- Eight dashboard/admin pages no longer 500: `/dashboard/counter`,
  `/dashboard/profile`, `/dashboard/redeem-voucher`, `/dashboard/referrals`,
  `/dashboard/settings`, `/setup`, `/admin/programs`, and
  `/dashboard/activity`. Each is a Server Component that passed a function
  prop into a `@merqo/ui` component — `LinkComponent={Link}` on
  `BackButton` for the first six, `DataTable`'s `columns[].cell`/
  `getRowKey` for the last two. `@merqo/ui` is client-bannered
  package-wide, so those props crossed the Server → Client boundary, which
  Next rejects at render. `BackButton`'s `LinkComponent` is optional (plain
  `<a>` fallback) so it's dropped; the two tables now render behind
  `"use client"` wrappers taking plain rows, mirroring
  `admin/vendors/vendors-table.tsx`. Same root cause as qkit's own
  production outage.
- `/legal/terms` now shows only loopkit's own Annex schedule, not every
  sibling kit's, via `@merqo/ui`'s new per-kit `getLegalDocSource`/
  `LegalDocument` scoping. `legal/accept/actions.ts`'s recorded
  `doc_sha256` now hashes that same scoped content.

- Bumped `@merqo/ui` to `v0.26.0` and switched `legal-gate.ts`/`legal/accept/
actions.ts` to import `LEGAL_VERSIONS`/`getLegalDocSource`/`isLegalCurrent`
  from its new `@merqo/ui/legal` subpath instead of the package root. Those
  are plain non-React functions, but the root export is bundled under a
  package-wide `"use client"` banner — calling them from server code (a
  Server Action, the server-only legal gate) threw "Attempted to call X()
  from the server but X is on the client". The gate's own fail-closed
  try/catch silently swallowed this, redirecting every vendor to
  `/legal/accept` instead of surfacing the real error.
- `merqoBaseUrl()`'s hardcoded fallback (`legal-gate.ts`, `legal/accept/
actions.ts`) pointed at a stale, dead `.vercel.app` host — confirmed by
  curl it 404s on every route, including `/`. merqo's real production
  host is `www.merqo.io` (confirmed live). `MERQO_BASE_URL` was never set
  as a Vercel env override on any kit, so this fallback has been hitting
  a dead host in production. Fixed the literal here; the primary,
  immediate fix is still setting `MERQO_BASE_URL` explicitly in Vercel —
  this is defense-in-depth for whichever environment forgets it.
- `VendorCustomerList`'s totals test used a loose `/8/` regex that also
  matched the row's last-seen date once it landed on the 8th of the
  month, failing CI non-deterministically. Asserts the exact rendered
  totals text instead.
- `ScratchCard`'s cover had a real opacity leak — the base gradient faded to
  65% black at one corner via `stopOpacity`, translucent enough that the
  win/lose label underneath was visible as a silhouette before scratching.
  Now a fully opaque two-stop gradient.
- The real customer card (`ProgramCardStatus`) never actually played a
  scratch animation: it mounts `ScratchCard` with `revealed` already `true`
  (the roll happens server-side at scan time) and never passed a
  `scratching` prop, so the card snapped straight to the fully revealed
  state on load. `scratching` is now optional — left unset, `ScratchCard`
  drives its own covered→scratching→revealed sequence off `revealed` alone
  (mirrors how `Wheel` already owns its spin from just `landedId`), so
  customers now get the same reveal beat Wheel customers get. The setup
  preview (`usePreviewAnimation`) is unaffected — it already passes an
  explicit `scratching` boolean every render, which keeps that call site
  fully caller-managed exactly as before.
- Dashboard onboarding tour re-triggered on every single dashboard load,
  even after a vendor's account was months old — `stampTourSeen` (`src/lib/
tour-prefs.ts`) used `.update()` against `loopkit.vendors`, but that table
  is created lazily (a vendor's first `/profile` save is their first write
  there), so any vendor who never visited `/profile` had no row to update.
  The update matched zero rows and returned no error, silently persisting
  nothing. Switched to `.upsert()`, matching the fix paykit already shipped
  for the identical "starts with no row" shape on its own `vendor_prefs`
  table.
- Two bugs in the redesign above: `Plant`'s leaf slots rendered pinned to
  the SVG's top-left corner instead of their stem position — a `transform`
  attribute (positioning) and a CSS `transform` (the pop-in scale) can't
  coexist on the same SVG element, and the leaf group had only the latter.
  Split into a static positioning `<g>` wrapping the animated one. Separately,
  `FlameLayers`' icon rendered at roughly half the size of `Cup`/`Plant` on
  the same card (`size-16`/`size-14` vs. their `size-32`) — resized to match.
- Second fast-follow round on the same redesign: `FlameLayers`' stage
  transitions pivoted at each shape's own center, reading as popping
  outward rather than rising from the logs — now pivots at its own
  bounding-box bottom instead, so a stage change grows/shrinks bottom-up.
  `Plant` had no idle motion at all
  (the reference design's sway never made it into the port) — added a
  `motion-safe:` ±2° sway, suppressed while wilting. `Cup` and
  `FlameLayers` still read visibly smaller than intended even at matched
  box sizes — both bumped 30% (`size-32`→`size-[166px]` for `Cup`;
  `size-32`/`size-28`→`size-[166px]`/`size-[146px]` for `FlameLayers`).
  The cup variant's 50%-progress stage was named "Quarter Full" — renamed
  to "Half Full" (`program-config.ts`'s `CUP_STAGE_NAMES`; the thresholds
  themselves were always even quarters, only the label was wrong). Plant/
  Cup also had no visible progress counter, unlike `FlameLayers`' own
  `"{stageName} — {filled}/{total}"` — `plantStrategy.progress()` now
  reports the same `filled`/`total` shape, surfaced through the existing
  shared `label`/`progress.label` line both card views already render.
- `/admin/activity` and `/admin/vendors` returned HTTP 500: both are
  `async` Server Components that passed function props (`formatAction`/
  `dateFormatter`, and the `DataTable` `columns` cell renderers + `getRowKey`)
  straight to `@merqo/ui` components, which ship as Client Components — a
  boundary React can't serialize a function across. `next build` didn't
  catch it because both routes are dynamic (`revalidate = 0`), never
  prerendered. Each `@merqo/ui` render is now extracted into a small
  `"use client"` wrapper that owns the callbacks
  (`src/app/admin/activity/activity-log.tsx`,
  `src/app/admin/vendors/vendors-table.tsx`); the pages pass only
  serializable data.
- Cards were visually indistinguishable from the page background in both
  light and dark mode — the Sealing Wax rebrand set `--card`/`--popover`
  to the exact same OKLCH value as `--background`. Restored a distinct
  card treatment in both modes (`src/app/globals.css`); both deltas were
  widened further in follow-up passes after reading as too subtle at a
  glance.
- The favicon/apple-touch-icon (`src/lib/brand-icon.tsx`) still rendered
  the old "Raspberry-Rose Punch & Gold" hex after the Sealing Wax
  rebrand — a real visible bug, not just stale docs.
- Onboarding tour re-triggered on a page refresh: the client-fired "seen"
  stamp was fire-and-forget and could lose a race against a fast reload.
  `src/lib/tour-prefs.ts`'s `stampTourSeen` now also runs synchronously in
  `dashboard/layout.tsx`'s own server render, durable regardless of what
  happens client-side.
- Bumped `@merqo/ui` to v0.14.1 — the kit-switcher (account menu's
  "Switch products") was sending vendors to a kit's `-sg.vercel.app`
  deployment host instead of its real `<kit>.merqo.io` domain, a
  different host from `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN=.merqo.io`'s
  shared-session cookie scope — bouncing a switching vendor into a login
  loop instead of a live session.
- Second frontend-design/impeccable critique pass (the first covered
  counter/benefits/FAQ/hero/stats/nav badge; this one hunted for what it
  missed): the login page's wordmark subtitle read "Sign in to your loopkit
  dashboard." even while the card below it read "Create your account" —
  a static, mode-independent string contradicting the mode-aware card
  copy — and the wordmark wasn't a link home, both deviations from qkit's
  reference login pattern that PRODUCT.md calls a binding cross-kit
  constraint (`src/features/auth/components/login-form.tsx`). The
  customer-facing `/c` card-check form stayed fully visible above the
  fetched card status after a successful lookup, pushing the actual
  content customers need — the reward status and the QR to show the shop —
  below a form they'd already filled in; it now collapses to a compact
  "Showing +65… / Not you?" summary once a result lands
  (`src/features/card-check/components/check-form.tsx`). The Settings
  page's qkit-integration panel told a free-tier vendor to "Upgrade to
  Pro" as plain, unlinked text instead of using the app's own established
  `ProLock` upgrade-CTA pattern used at every other point of friction,
  dead-ending the vendor with no path forward
  (`src/app/dashboard/qkit-earn-settings.tsx`). The `/setup` page rendered
  the literal same heading and paragraph ("Free plan: 1 program" / "You're
  on the free plan, which includes one loyalty program.") twice in a row
  for a free-tier vendor at their program cap — once as the page header,
  again inside the upsell card immediately below it; the header now reads
  "Add a program" / "You've reached your plan's program limit." instead
  (`src/app/setup/page.tsx`).
- Customer search inputs on the dashboard customers page relying on
  placeholder text alone, with no accessible label (failed WCAG
  1.3.1/3.3.2). Paired each with a screen-reader-only `Label`, matching
  the pattern already used on `activity-filters.tsx`.
- The program-card Edit link's ~28x28px hit area falling well short of
  the ~44x44px touch-target guideline on a dashboard used standing at a
  stall on phone/tablet. Enlarged the tap target.

- Dashboard onboarding tour re-running on every visit to the overview page
  instead of staying dismissed. Root cause: the `@merqo/ui` v0.8.1/v0.9.0
  migration swapped the dashboard nav's Next.js `<Link>`s for the shared
  `DashboardNav`'s plain `<a>` tags (that package has no Next.js
  dependency), so every dashboard nav click became a full-page hard
  navigation instead of a client-side transition. The existing
  stamp-tour-seen-on-start write (a Server Action call) raced that
  navigation: a vendor who clicked a nav link shortly after the tour
  auto-started (very plausible — it's the natural reaction to an intrusive
  overlay) unloaded the page before the write landed, aborting it and
  leaving `tour_seen_at` unstamped, so the tour auto-ran again next visit.
  Replaced the Server Action with a `POST /api/tour-seen` Route Handler
  called via `fetch(..., { keepalive: true })`
  (`src/components/dashboard-tour.tsx`, `src/app/api/tour-seen/`) —
  `keepalive` guarantees the browser finishes the write even after the
  document that started it unloads, which a Server Action's own internal
  fetch cannot opt into.
- Dashboard onboarding tour now stamps `tour_seen_at` as soon as it
  auto-runs, not when it finishes — a refresh mid-tour no longer makes
  it re-run on every dashboard load.
- Google OAuth sign-in now forces the consent screen to English
  (`hl=en`), matching the fix already shipped in paykit/merqo.
- Landing nav's "Log in" link renamed to "Sign in" for cross-kit label
  parity.
- Login page's Google icon now lives in its own `google-mark.tsx`
  component, matching the shared component used across every kit's login
  page (cross-kit login-page parity pass).
- Browser-tab title now uses the cross-kit "Name | Tagline" Title Case
  format: "Loopkit | Loyalty Cards" (was "loopkit: loyalty cards").
- `.husky/lib/pre-commit.sh` used `xargs -d '\n'`, a GNU-only flag not
  supported by BSD xargs (macOS default) — broke every local commit
  touching a staged .ts/.tsx/.js/.mjs/.cjs file. Swapped for portable
  `tr '\n' '\0' | xargs -0`.

- Browser-tab title lowercased to match the kit naming convention (was
  "LoopKit: stamp cards", PascalCase reserved for the logo mark only) and
  tightened to "loopkit: loyalty cards".
- Dashboard and landing navbar height, padding, and logo size now match
  qkit's spec (`px-5 py-3.5`/`py-4`, `text-3xl` logo, `font-semibold` not
  `font-extrabold`).

- Dashboard nav's mobile burger and inline Dashboard/Customers/Activity/Stats
  links now use the shadcn `Button` component instead of hand-rolled
  `<button>`/`<Link>` markup, matching qkit's pattern; the burger also gained
  an `aria-expanded` attribute reflecting its open/closed state.
- Landing nav rendered a Faq (`id="faq"`) section with no way to reach it —
  added an FAQ button (hidden below `sm`, anchored to `#faq` via a plain
  `<a>` for a reliable same-page hash jump), matching qkit's header
  placement before the auth CTAs.
- `/dashboard/profile` and `/dashboard/settings` were both missing the "Back
  to dashboard" `BackButton` that qkit renders on its equivalent profile
  page — wired the existing `BackButton` component (already used on
  `/setup` and `/dashboard/counter`) into both.
- Login form's submit button could visibly re-enable mid-transition right
  after a successful sign-in: `router.push`/`router.refresh` return before
  the navigation lands, so `useAsyncAction`'s `finally` flipped `pending`
  back to `false` while the old page was still showing. Ported qkit's
  `navigatingAway()` helper into `use-async-action.ts` (a promise that
  never resolves) and `await` it at the end of the login form's
  email/password and phone-onboarding success branches — the component
  unmounts once the new route lands, so `pending` correctly never resets.
- Fourth round of user-reported follow-up: the win/lose result shown for
  Wheel could still be wrong/absent (no confetti even on a win), and the
  popup sat in a corner disconnected from the wheel itself. Root cause: the
  win/lose value was tracked as a _separate_ piece of state in `PreviewCard`
  that had to stay in sync with `Wheel`'s own async, variable-duration
  settle animation — two independently-updated sources of truth for the
  same fact is a real desync surface. `Wheel` now derives "won" itself,
  directly from the landed segment's `reward` flag, the instant it
  settles, and renders its own win/lose overlay directly on the wheel
  (matching how `CardBurst`'s confetti already overlays it) instead of a
  caller-positioned corner badge. `onSettled({won})` still exists so
  `PreviewCard` can gate the (shared, lives-at-that-level) celebration
  burst on "has the wheel actually finished," but the result itself has
  exactly one source now.
- Wheel segments' color picker is now a shadcn-composed `ColorPicker`
  (`ui/popover.tsx` + the `react-colorful` library, newly added) instead of
  a native `<input type="color">`, matching the rest of the app's shadcn
  styling rather than handing the picker UI to the OS/browser.
- Third round of user-reported follow-up on the card animation pass:
  - Wheel: the win/lose pill and celebration burst could appear (and the
    burst fully finish) well before the wheel had visually stopped
    spinning — they fired on the parent's fixed reveal timer, while the
    wheel's settle duration became a real, variable physics computation in
    the prior fix round and no longer necessarily matched it. `Wheel` now
    takes an `onSettled` callback, fired exactly when its own settle
    simulation finishes; `PreviewCard` gates both the pill and the burst
    on it for wheel views. (This was very likely also why confetti seemed
    to not show at all on a win — it burst and fully finished while the
    wheel was still visibly spinning, so by the time the wheel actually
    stopped there was nothing left to see.)
  - `CardShell`'s idle sheen (a drifting `conic-gradient` band) is removed
    entirely — it read as an ugly artifact ("irritating arrow-like shadow
    moving left and right"), not a holographic shine.
  - Sprout/Fill the Cup's `visits_to_bloom` field never had the 5/10/15
    quick-pick chips Stamp/Flame/Points Club's `stamps_required` field
    already had — a plain feature-parity gap. Added the same chips (6/10/15,
    within the field's 4-20 range).
  - Wheel segments can now take a vendor-picked color from a new
    `<input type="color">` swatch per segment in the setup editor —
    threaded through `SegmentInput`/`segmentInputSchema`/`buildChanceConfig`/
    `ChanceSegment`/`ProgressView` to `Wheel`'s rendering, with an
    outlined-white-text treatment so labels stay legible against any
    picked color. Falls back to the existing emerald/rose default when
    unset, so existing programs are unaffected.
- Second round of user-reported follow-up on the wheel/scratch-card fixes
  below — the first pass's fixes were real but insufficient:
  - Wheel: the free-spin phase and the settle phase were still two
    separately-eased CSS curves (just both via `transition` this time
    instead of `animate-spin`+`transition`), so the spin still read as
    "constant speed, then suddenly so fast" at the phase boundary — a
    fixed easing curve chosen without knowing the actual handoff velocity
    can't help but either restart slow or restart fast. Replaced with a
    `requestAnimationFrame`-driven real constant-angular-deceleration
    ("friction") physics simulation: the free-spin phase itself
    continuously decelerates from the first frame (not a flat constant
    speed), and the moment the target segment becomes known, a fresh
    physics solve reads the _exact_ velocity the free-spin phase had
    reached and computes a deceleration that brings the wheel to a dead
    stop precisely on target — continuing the same velocity across the
    boundary instead of restarting a new curve.
  - Wheel: reward vs. non-reward segments were a low-contrast gold/muted
    gray pairing that didn't read as an unambiguous win/lose signal.
    Reward segments now render emerald, non-reward segments render muted
    rose.
  - `ScratchCard`: the reveal only animated on the very first cycle — this
    component remounts fresh every scratch cycle, and it used a CSS
    `transition` for the reveal, which needs an already-committed "before"
    frame on the _same_ DOM node to interpolate from; a freshly mounted
    node's very first paint has no such prior frame, so the transition
    silently never played on cycle 2 onward. Replaced with a `@keyframes`
    `animation` (`.scratch-draw-in` in `globals.css`), which always plays
    its full declared timeline on a fresh element regardless of prior
    state — reliably replays every cycle.
  - `ScratchCard`: replaced the single clean zigzag reveal path with 3
    overlapping, staggered, irregular strokes of varying width, run
    through an SVG `feTurbulence`/`feDisplacementMap` filter that roughens
    each stroke's edge into a torn/scratched texture instead of a smooth
    round-capped line — closer to how an actual coin/fingernail scratch
    looks (uneven coverage building up over a few passes) than one
    uniform sweep.
- User-reported, post-deploy follow-up on the card animation-polish pass
  below: `CardShell`'s tilt set `transform-style: preserve-3d`, which
  combined with the same element's `overflow-hidden` is a documented CSS
  rendering conflict — the card visibly distorted/"expanded" whenever
  `CardBurst`'s celebration was active while tilted. Removed (children now
  correctly paint onto the tilted plane as a flat 2D surface, which is what
  a card-tilt effect should do anyway).
- The Wheel's spin read as choppy: the free-spin phase used a CSS
  `animate-spin` keyframe handed off to a separate settle `transition` once
  the result landed — a documented source of a visible jump, since the
  browser doesn't reliably carry the animation's current computed angle
  into the new transition. Replaced with one continuous,
  monotonically-increasing rotation value driven by React state +
  `transition-transform` throughout, so there is only ever one animation
  mechanism, never a handoff.
- The Wheel's landing also used an artificial "back-out" bounce (overshoot
  past the target, then rock back) that didn't read as real physics — a
  friction-decelerating wheel just slows smoothly to a stop, it doesn't
  spring past and rebound. Replaced with a strong `cubic-bezier(0.16,1,0.3,1)`
  ease-out (no overshoot), the curve real prize-wheel implementations use
  for friction-based deceleration.
- `ScratchCard`'s reveal ("a handful of diagonal capsule bars sweep in")
  didn't read as an actual scratch card. Replaced with an SVG mask
  revealed by a randomized, irregular "scratched by hand" path
  (`stroke-dasharray`/`dashoffset`, punching real transparent holes in the
  cover along the trail) instead of uniformly fading the whole cover's
  opacity.
- `CardBurst`'s reward celebration felt sparse. Bigger and more pieces (24
  → 40), randomized size (was a fixed 8px) and a mix of square/circle
  shapes, and a wider spread radius.
- `SupportForm`'s category `ToggleGroup` was missing `spacing={1.5}`,
  rendering the category buttons edge-to-edge instead of qkit's
  separated-pill layout.
- The dashboard account-menu trigger showed only the bare avatar — the
  stall name was visible only once the dropdown was opened, unlike qkit's
  trigger which shows the name (or an "Account" fallback) plus a chevron
  beside the avatar at `md:` and up. Now matches.
- The dashboard account-dropdown label leaked the vendor's email — as the
  primary line when no stall name was set, or as the subtitle when one
  was. Now matches qkit's dropdown exactly: stall name (or a "Your stall"
  placeholder) as the primary line, a static "Vendor account" subtitle
  always, no email in either.
- `/dashboard/profile`'s two-column layout used CSS `columns-2` (visual
  order could drift from DOM/tab order) with the wrong section order;
  rebuilt onto two independent flex-column stacks with the locked
  cross-kit order (column 1: stall name, profile icon, change password;
  column 2: display name, social links).
- The dashboard's shared shop QR block overflowed its card on mobile: the
  link-text container's parent used `items-start` in the mobile
  (`flex-col`) layout, which sizes flex children to their own content
  width rather than the container's width, so `min-w-0`/`truncate` on the
  long URL never actually took effect. Fixed with a `self-stretch`
  (mobile) / `self-auto` (`sm:` and up) override.
- `/dashboard/customers`'s program-switcher + search row could overflow on
  narrow phones (the search `<input>` had no `min-w-0`, so it refused to
  shrink below its intrinsic width, pushing the Search button off-screen);
  now stacks the switcher above a full-width search form below the `sm`
  breakpoint, matching the activity filters' existing mobile pattern.
- `/dashboard/activity`'s program switcher sat as a bare, unlabeled,
  differently-styled control (no border/shadow, no shared card) next to
  the bordered/shadowed `ActivityFilters` card, and didn't stack full-width
  on mobile like the filter fields did. `ProgramSwitcher` now composes as
  that card's first field (a "Program" label + trigger matching Type's
  styling and mobile stacking) instead of a separate sibling — `ProgramSwitcher`
  gained optional `triggerId`/`triggerClassName` props for this, defaulting
  to its existing bare look on Customers/Stats.
- `GET /api/merqo/vendor-status` and the `/admin` console's vendor-email
  lookup (`admin-data.ts`) both only ever read the first 1000 auth users
  (`listUsers`' default page size) — past that, a vendor would silently
  resolve as "inactive" to merqo, or go missing from the admin console.
  Extracted a shared `listAllUsers()` (`src/lib/list-all-users.ts`) that
  paginates to completion; both call sites now use it.
- `.claude/worktrees/` is now excluded from `.gitignore`, `eslint.config.mjs`,
  and `tsconfig.json` — previously only `.prettierignore` knew about it, so
  a sibling worktree's un-migrated source could trip false-positive lint
  errors on a fresh checkout.
- `/setup`'s "Schedule retirement" action was silently unreachable for Pro
  vendors — `canCreate` is unconditionally true for Pro (unlimited
  programs), so the old view-routing check let it always win over the
  `schedule` query param, showing the create form instead. Fixed via a new
  `resolveSetupView` precedence that gives explicit query-param intents
  priority over the ambient `canCreate` default.
- Opening any Radix dropdown/dialog (e.g. the dashboard's account menu)
  could visibly shift the centered page content, since the scrollbar's
  gutter wasn't reserved ahead of time — `scrollbar-gutter: stable` now
  keeps that space allocated whether or not a scrollbar is actually shown.
- Dashboard's Shop QR + Scan quick-actions row could stretch wider than its
  card (pushing the QR link/labels past their intended width) — the two
  flex children were missing `min-w-0`, so neither could shrink below its
  content's natural width.

### Added

- Program mechanics, stamp visual styles, custom stamp color, and the "via
  LoopKit" shop-poster branding are now Pro-gated (previously only program
  count was): a free vendor may save a stamp card in its classic look only,
  every other family (Growth/Points/Chance), premium stamp style
  (seal/ink/punch/charm), and custom color needs Pro. The type picker and
  stamp-style/color pickers stay fully clickable and previewable for a free
  vendor, marked with a small "Pro" lock badge; the block happens server-side
  on Save (`src/lib/program.ts`'s `canUseFamily`/`canUseStampStyle`/
  `canUseColor`, enforced by every program-writing action's shared
  `mechanicGateError`). Also fixes a real bug this surfaced: `stamp_style`/
  `stamp_color` were never read from the submitted form, so nothing a vendor
  picked in the Stamp style section ever saved.
- Editing a stamp goal or reward wording on a loyalty card that customers already hold now asks the vendor to confirm, spelling out that existing stamps are kept and the goal or wording only changes going forward.
- Stamp programs can carry an optional reward cost estimate (SGD), edited
  from the program form and stored as integer cents in
  `programs.reward_cost_cents` (migration 0045). Feeds the reward-cost view
  on the upcoming dashboard Overview. `src/lib/money.ts` holds the
  dollars/cents conversion (`dollarsToCents`, `centsToDollars`,
  `formatSgd`).
- The vendor Customers list has segment chips (all / reward ready / new
  this week / not seen 30d+), a sort control (last visit / longest away /
  closest to reward), and a Serve action on every row that opens that
  customer at the counter.
- `src/lib/stats.ts` gains three pure helpers for the vendor dashboard
  Overview: `returnRate90d` (share of 90-day-active customers who are
  repeat visitors), `regularsGoneQuiet` (regulars whose last visit is 21
  to 40 days ago, worth a win-back nudge), and `cardsNearReward` (cards
  one or two stamps short of the reward). It also gains `countRegulars`,
  `countNewThisMonth`, `sgtMonthStart` (pure) and `getVendorOverviewInputs`
  (impure shell) feeding the new Overview.
- `src/lib/phone.ts` gains `maskPhone`, a vendor-facing partial phone mask
  for the Overview's recent-activity list.
- `/about` — a public "Why Merqo" page: `@merqo/ui`'s shared `AboutMerqo`
  component (the qkit origin story, one source reused by every kit's own
  `/about`), linked from the landing `Nav` and `Footer`.
- Legal Terms of Service and Privacy Policy pages (`/legal/terms`,
  `/legal/privacy`), linked from the footer, plus a session-level
  acceptance gate: a vendor whose acceptance is missing or older than
  merqo's current `LEGAL_VERSIONS` is redirected to `/legal/accept` before
  reaching the dashboard, matching the pattern already used for the
  `/login` redirect. Accepting records the timestamp and IP/user-agent
  with merqo (not stored locally) via merqo's `POST
/api/merqo/legal-accept`.
- `GET /api/merqo/vendor-activity?email=` — merqo's cross-kit vendor
  detail view now gets real per-vendor loyalty activity (programs, cards,
  stamps/rewards in the last 30 days) instead of nothing.

- Admin `/admin/activity` tab rendering `admin_audit` via `@merqo/ui`'s
  shared `AuditLogTable` — the first kit-family reader of an audit trail
  that every kit already writes to but none previously displayed.
- Onboarding step wizard for first-run program creation: `/setup`'s create
  flow (not edit, not a scheduled type-change, not an in-place type swap)
  now walks a vendor through Type → Basics → Rules with a numbered
  progress indicator instead of one long page, `Next: Rules` disabled
  until a card name is entered, and the optional "Stamp mark" section
  collapsed behind a "Show advanced options" toggle. Every field stays
  mounted across steps (hidden via the native HTML `hidden` attribute,
  not unmounted), so nothing loses its value going Back. Editing an
  existing program keeps the original single-page layout unchanged.

- Manual stamp adjustment and a per-customer detail view — the real day-2
  ops gap: a vendor's only correction tool used to be "Regenerate card," a
  full reset that also invalidates the customer's QR. `/dashboard/customers/
[phone]` shows every card a customer holds across the vendor's own
  programs, their full activity history, and (for classic Stamp-type
  programs) an "Adjust stamps" action — a `±` delta with a required reason,
  clamped at 0, logged as its own `stamp_events` kind (`adjust`, distinct
  from a real stamp) via `loopkit.adjust_stamp` (migration `0042`). Free-tier,
  not Pro-gated. Growth/Points/Chance cards are out of scope for this pass.

- Birthday bonus for Stamp programs: customers can optionally self-enter
  their birthday on the card-check page (`loopkit.set_customer_birthday`,
  anon-scoped to the exact vendor+phone pair). A vendor opts a Stamp
  program in via a new edit-mode toggle; the next visit on or after the
  birthday grants one bonus stamp, once per year, via a lazy
  check-on-next-visit trigger on `stamp_events` — no cron. Reuses
  `add_stamp`'s real threshold-crossing/reward-voucher accounting (now
  factored into `loopkit._add_stamp_unchecked`) instead of a second,
  parallel stamp-granting path. Migration `0041`.
- Per-mechanic stats breakdown on the vendor-wide `/dashboard/stats` page:
  a new "By mechanic" card groups enrolled/visits/redemption-rate by which
  named mechanic (Stamp/Growth/Chance Card) a program's engine `type`
  belongs to, shown only when a vendor runs 2+ distinct mechanics.
- Host/couple-facing referral mechanic for event-cart vendors
  (`/dashboard/referrals`): a vendor names one of their own active
  programs plus a host's phone (the bride/groom/organizer who chose them),
  and gets a shareable `/c?v=<vendorId>&ref=<code>` link. Every distinct
  guest who joins through that link earns their own card as usual and
  bumps the host one stamp/visit on the named program — credit-routing on
  an existing program, not a new engine type. New `vendor_join_referred`/
  `apply_referral_credit` RPCs and `loopkit.referral_hosts`/
  `referral_credits` tables (migration `0040`); `vendor_join` itself is
  unchanged for every existing caller.
- Cross-kit audit-trail sweep: extracted `admin_audit`'s insert helper out
  of `src/app/admin/actions.ts` into a shared `recordAudit`
  (`src/lib/admin-audit.ts`, no behavior change for the existing 5 admin
  actions) so it can be reused outside `/admin`. `POST
/api/merqo/vendor-provision` — the one place merqo mutates a vendor's
  access on loopkit directly, over a bearer secret with no signed-in admin
  behind it — now calls it too, attributing the action to the provisioned
  vendor's own id with a `detail.actor: "merqo_system"` sentinel. Migration
  `0039` also revokes `update`/`delete` on `loopkit.admin_audit` from
  `service_role` (RLS already blocked `authenticated`/`anon`; the app only
  ever inserts), and `AGENTS.md` now states a 5-year retention policy for
  `admin_audit`, matching IRAS record-keeping norms.
- Vendor Telegram Connect (Phase A2) — retires loopkit's own Telegram bot
  in favor of merqo's shared one. `redeemAction`'s vendor alert
  (`notifyRedemptionOnTelegram`) now calls a new `notifyVendor`
  (`src/lib/merqo-customer-notify.ts`), posting to merqo's
  `POST /api/merqo/notify-vendor` instead of a local `vendor_telegram`
  lookup + `sendTelegramMessage` call. Deleted entirely: the Phase A
  webhook route (`src/app/api/telegram/webhook/`), `src/lib/telegram.ts`,
  `src/lib/telegram-link.ts`, the dashboard settings "Connect Telegram"
  section, and `disconnectTelegramAction`. Migration `0037` drops
  `loopkit.vendor_telegram`/`loopkit.telegram_link_tokens` (added by
  `0036`) — no data carries over, so **any vendor who'd linked loopkit's
  own bot must reconnect once via merqo's own profile page**; this is an
  expected consequence of the retirement, not a regression.
  `TELEGRAM_BOT_TOKEN`/`TELEGRAM_BOT_USERNAME`/`TELEGRAM_WEBHOOK_SECRET`
  are gone — `MERQO_BASE_URL`/`MERQO_CUSTOMER_SECRET` (already used by the
  customer-notify call below) now also power the vendor alert. Depends on
  merqo's own Phase A2 rollout (PR #51) already live.
- Customer-notify vendor toggle — a vendor-level on/off switch (default
  on, opt-out) for `redeemAction`'s customer redemption-confirmation
  message, a fast-follow on the customer Telegram connect work above. New
  `loopkit.vendor_notify_settings` table (migration `0038`,
  `customer_telegram_notify_enabled` boolean, default `true`) with a
  `for all` own-row RLS policy and `select, insert, update` granted
  directly to `authenticated` — a vendor upserts their own row under RLS
  from a server action, not service-role-only like `vendor_telegram`/
  `telegram_link_tokens` used to be. `redeemAction` reads the row via a
  new `customerNotifyEnabled` helper and skips `notifyCustomerByPhone`
  only when a row exists AND the flag is explicitly `false` — a vendor
  who's never visited `/dashboard/settings` (no row at all) still gets
  the confirmation, resolved in application code rather than relying on
  the column default alone. New `saveCustomerNotifySettingsAction`
  (same upsert-on-`vendor_id` shape as `saveQkitEarnConfigAction`) backs
  a new switch in `/dashboard/settings`
  (`src/app/dashboard/customer-notify-settings.tsx`), not Pro-gated.
  See `docs/superpowers/specs/2026-08-16-customer-notify-vendor-toggle-design.md`.
- Customer Telegram connect (reuse-only) — loopkit's half of the cross-kit
  Phase B+D rollout. `redeemAction` now also calls a new
  `notifyCustomerByPhone` (`src/lib/merqo-customer-notify.ts`) as a
  sibling to the existing vendor Telegram alert, posting to merqo's
  `notify-customer` endpoint in its `phone` lookup mode so a customer who
  already connected Telegram via qkit (with a matching phone number)
  gets a redemption confirmation too. No new UI, no new table, no connect
  flow — loopkit never mints its own connect token, only reuses a
  standing connection merqo already has. `MERQO_BASE_URL`/
  `MERQO_CUSTOMER_SECRET` are optional; a failure or a missing connection
  never affects `redeemAction`'s own returned result. Depends on merqo's
  own Phase B+D endpoints (PR #50) already live.
- Telegram reward-redemption alerts — loopkit's half of the cross-kit
  Telegram Phase A rollout. A vendor connects Telegram once from
  `/dashboard/settings` via a deep-link QR code (reusing the existing
  `src/lib/qr.ts` QR renderer, no new QR library); every reward
  redemption then fires a message to their linked chat via
  `redeemAction`. New `loopkit.vendor_telegram`/`loopkit.telegram_link_
tokens` tables (migration `0036`, no client write grant — every write
  goes through the service-role webhook route or the settings page's
  token-issuing/disconnect actions), a signature-verified webhook route
  (`src/app/api/telegram/webhook/`), and `src/lib/telegram.ts`/
  `src/lib/telegram-link.ts`. A missing link, a lookup failure, or a
  send failure is caught and logged — never affects `redeemAction`'s own
  returned result. `TELEGRAM_BOT_TOKEN`/`TELEGRAM_BOT_USERNAME`/
  `TELEGRAM_WEBHOOK_SECRET` are optional; see `docs/DEPLOY.md`'s
  "Telegram bot setup" for the manual one-time `setWebhook` step.
- Cross-kit customer identity substrate: `sync_customer_on_card`/
  `sync_customer_on_activity` (migration `0035`) now also write to the
  shared `merqo.customers` table (merqo migration `0018`) alongside the
  existing local `loopkit.customers` write. Additive only — loopkit's own
  dashboard keeps reading `loopkit.customers` exactly as before; no new UI
  yet. Guarded against loopkit-only local/CI `supabase start` (no merqo
  schema present) the same way `0030_vendor_feedback_backfill.sql` is.
- "Switch products" submenu in the dashboard account menu (via `@merqo/ui`
  v0.13.0's `switchKits` prop), letting a signed-in vendor jump straight to
  the other live Merqo kits — qkit, paykit, stockkit — since SSO via the
  shared `.merqo.io` cookie already signs them in everywhere. Static list,
  no new API call.
- Admin-tunable Pro pricing — loopkit's first-ever live price. A new
  single-row `loopkit.pricing` table (migration `0034`, seeded at
  $4.99/mo) backs a `setPricing` admin action and `@merqo/ui`'s new
  `PricingForm` component, wired into `/admin` so an admin can retune the
  price with no redeploy. `/dashboard/plan` now shows the live price
  (`$4.99 / month`) in place of the old "no card needed yet" copy with no
  dollar figure at all. The manual "ask us to upgrade" grant flow
  (`requestUpgrade`/`UpgradeCta`/`setVendorPro`/`resolveUpgradeRequest`) is
  unchanged — this is a display/expectation-setting change, not a
  checkout change.
- Dashboard onboarding tour (ported from qkit/stockkit): a `driver.js`
  overlay auto-runs once on first login, spotlighting the shop QR block,
  Customers, and the account menu, replayable via a floating "?" button.
  Tracked server-side via a new `vendors.tour_seen_at` column, not
  localStorage, so it's consistent across devices.
- `supabase/config.toml` — loopkit was the only one of the 5 Merqo repos
  without a local-dev Supabase CLI config. Added to match the format
  merqo/qkit/paykit/stockkit already share (same local ports, Google OAuth
  external provider, `auto_expose_new_tables = false` with explicit
  Data-API grants), plus the matching `SUPABASE_AUTH_EXTERNAL_GOOGLE_*`
  entries in `.env.example`.
- `BackToTop` scroll-to-top button on the landing page (ported from qkit).
- Shared-session SSO across `*.merqo.io` kits: `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN`
  scopes the Supabase auth cookie to `.merqo.io` in production, so signing
  in on one kit signs you in on the rest. A one-time cleanup in
  `src/lib/supabase/middleware.ts` clears each already-signed-in vendor's
  pre-existing host-only cookie (forcing a single re-login) without
  clobbering a same-request token refresh.
- New `POST /api/merqo/vendor-provision` endpoint and
  `loopkit.provision_default_program` Postgres function, letting the Merqo
  hub one-click-activate a vendor onto loopkit: creates the vendor's
  `vendors` row and a default free-tier "Starter" stamp program, bearer-
  gated by a dedicated `MERQO_PROVISION_SECRET` (`provisionBearerOk`,
  separate from the existing `MERQO_METRICS_SECRET` used by the read-only
  merqo routes). `provision_default_program` is idempotent on whether the
  vendor already has any program row, not on the `vendors` table, so
  re-provisioning a vendor who already has a program (default or
  custom) never adds a second one.
- `Stats` gains an "Expired unclaimed (30d)" tile, sourced from the
  `reward_vouchers` ledger (`countExpiredVouchers`) — added alongside,
  not replacing, the existing `stamp_events`-sourced `rewards30d`/
  `redemptionRate` tiles, per
  `docs/superpowers/specs/2026-07-16-reward-voucher-ledger-design.md`'s
  explicit decision not to risk a regression migrating those.
- Test coverage for the `/admin` console's data layer (`admin.ts`,
  `admin-data.ts`) and `rate-limit.ts`, previously untested — the one
  surface handling cross-vendor sensitive data had zero automated
  coverage.
- `e2e/route-protection.spec.ts`: signed-out redirects for
  `/dashboard`/`/setup`, a signed-out 404 for `/admin`, and the
  no-DB-call fallback copy for `/c`/`/earn` without their required query
  param — the e2e suite's first coverage of anything beyond the public
  landing/login smoke pages.
- Reward-voucher ledger (`loopkit.reward_vouchers`, migration
  `0027_loopkit_reward_vouchers.sql`): every earned reward across all
  program types (Stamp, Plant, Wheel, Scratch, Lucky) now creates a voucher
  row with `active`/`redeemed`/`expired` status. Redeem actions now require
  an active, non-expired voucher rather than only checking raw
  `stamp_count`/`growth` against the threshold.
- New `programs.reward_expiry_days` config (1–3650 days, optional) lets
  vendors set an expiry window for unclaimed Stamp/Plant rewards. Expiry is
  checked lazily — on `add_stamp`, Plant's `apply`, and the counter's
  lookup action — and forfeits the expired voucher's threshold worth of
  `stamp_count`/`growth` (floored at 0). No cron job required.
- Setup form: new reward-expiry field for program types that support it.
- Profile settings: a new "Social & website" section (website/Instagram/
  Facebook/TikTok), backed by the shared `merqo.vendor_profile` table
  loopkit already partially used (`/setup`'s vendor-name seeding). Ported
  from qkit's identical feature.

### Changed

- Pin shared UI to audited commit `989d934c1cc8d957ff383934debf8ef083b6b6a4` with matching build permissions.
- Qualify referral and points-offset RPC columns in forward migration `0060`, fixing output-parameter naming conflicts exposed by database CI without changing grants or locking.

- Remove an exact duplicate plant-redemption SQL fixture; the canonical twelve-case parity fixture remains.

- Bumped `@merqo/ui` to `v0.31.2`. v0.31.0 replaced the package-wide
  `"use client"` banner with per-module directives, so a plain-data export
  is a real value inside a Server Component rather than an opaque
  client-reference stub — the root cause of the 2026-09-18 RSC crashes.
- Adopted four primitives promoted into `@merqo/ui` v0.31.0, deleting the
  loopkit copies: `safeRedirectPath` and `resizeToWebp` (were
  `src/lib/safe-redirect.ts` / `image-resize.ts`), `BackToTop` (was
  `src/components/landing/back-to-top.tsx`) and `GoogleMark` (was
  `src/features/auth/components/google-mark.tsx`).
- `BackButton`, `ElevatedCard`, `SOCIAL_LINK_FIELDS`/`SocialLinksFields`,
  `qrSvg`, and the landing `Footer` now come from `@merqo/ui` (bumped to
  v0.29.1) instead of a loopkit-local copy — each was confirmed duplicated
  across 2 or more sibling kits before promoting, no behavior change
  intended.
- Bumped `@merqo/ui` to `v0.30.0`.
- Rewards a customer earns now expire 90 days after being granted by default. A vendor who wants a reward to never expire clears the expiry field when setting up the card. Existing programs are unchanged.
- The dashboard home is now a vendor briefing (regulars and cadence, base
  stats that explain themselves on tap, a 7/14-day visits trend, "worth a
  look" actions, what the rewards cost this month, recent activity)
  instead of a program launcher. The shop QR and scan-to-route blocks
  move off the home screen; "Serve a customer" is an in-page button that
  remembers the last program served on this device.
- Onboarding tour's first step is retitled from "Your shop QR" to "Your
  dashboard" and describes the new briefing view, since the join QR now
  lives on the Counter, not the dashboard home.
- The Counter is scan-first: a large scan target is the primary action,
  manual phone entry collapses into a fallback, the active card starts
  empty, and a vendor can add a new customer or print a shop join poster
  inline. A missing `?p=` now routes to the busiest active program instead
  of bouncing to the dashboard, the last-worked program is remembered per
  device, and the most recent stamp has a one-level Undo.
- Onboarding tour's Customers step now says explicitly that scanning the
  shop QR only joins a customer to a program, it doesn't add a stamp by
  itself — a vendor could otherwise assume the scan itself was the
  scan-to-earn step, since the tour never connected the QR step to the
  separate vendor-side "search and add a stamp" step.
- Dropped the required typed legal-name field from the acceptance
  checkbox — a plain ToS/Privacy clickwrap doesn't need a signatory name
  for evidentiary strength beyond the existing (vendor_email, auth_uid,
  doc_type, doc_version, ip, user_agent, timestamp) record merqo already
  keeps. `@merqo/ui` bumped to `v0.25.0` (`TermsAcceptanceCheckbox` no
  longer takes `legalName`/`onLegalNameChange`; a pre-lawyer-review
  legal-wording pass and a "← Back" button landed on `/legal/*` pages;
  the new `AboutMerqo` component above also shipped in this bump).
- Points Club programs become a real accumulate-then-spend reward shop, in
  two vendor-chosen redemption modes:
  - **Catalog mode**: a vendor defines fixed-point reward items; a customer
    with enough points redeems one for a voucher (a `voucher_token` mirroring
    `cards.card_token`), scanned and confirmed at the counter on a new
    `/dashboard/redeem-voucher` screen.
  - **Offset mode**: points are spent as a dollar discount at checkout via
    a new `applyPointsOffsetAction` on the vendor counter.
  - Migration `0043_loopkit_points_reward_shop.sql` adds voucher tokens and
    4 RPCs (`voucher_by_token`, `redeem_voucher_by_token`,
    `select_points_reward`, `apply_points_offset`). `checkStatusAction` now
    surfaces a customer's active vouchers; `resolveTokenAction` returns a
    discriminated union so a scanned voucher routes to the new redeem
    screen instead of the card flow.
- Stamp Card programs get a vendor choice of 5 stamp skins and an accent
  color, free for every vendor with no Pro gate:
  - `StampDots` gains a `style?: "dots" | "seal" | "ink" | "punch" | "charm"`
    prop (default `"dots"`, unchanged from before this feature) and an
    optional `color?: string` hex accent — classic dots, a pressed wax-seal
    dome, a rotated ink-stamp ring, a die-cut punch hole, or a small brass
    coin, each still layering the vendor's existing preset-icon/photo mark
    choice on top. The reward stamp always stays gold, untouched by the
    color picker. Vendors pick both in `/setup` (a new "Stamp style"
    section, shown only for plain-dot stamp cards) via
    `stamp_style`/`stamp_color`, stored in the program's existing `config`
    JSONB (no migration needed) and threaded through `StampConfig`/
    `ProgressView` to both the setup preview and the real customer card.
  - Deliberately not Pro-gated: 3 direct competitors (Loopy Loyalty,
    Stamp Me, Stampet) were researched before building — none gate a
    mechanic's card type by tier, and none monetize customization this
    granular either.
- Scratch Card programs now get a real drag-to-scratch reveal and a vendor
  choice of 3 cover materials:
  - `ScratchCard` gains a `coverStyle?: "foil" | "wax" | "ticket"` prop
    (default `"foil"`) — brushed gold foil, a sealing-wax panel with an
    embossed medallion, or a charcoal ticket stub with a dashed center line
    and corner folds. Vendors pick one in `/setup` (a new "Scratch cover"
    section, scratch-only) via `scratch_cover_style`, stored in the
    program's existing `config` JSONB (no migration needed) and threaded
    through `ChanceConfig`/`ProgressView` to both the setup preview and the
    real customer card.
  - For the real customer card specifically, `ScratchCard` now also mounts
    a `<canvas>` layer over the existing SVG-stroke reveal: real
    `pointerdown`/`pointermove`-driven erasing (`globalCompositeOperation:
"destination-out"`, a soft radial brush), auto-settling once ~55% is
    cleared. This is a strict progressive enhancement, not a replacement —
    `getContext("2d")` is feature-detected, and whenever it's unavailable
    (jsdom, which is why the SVG strokes stay the fully-tested fallback
    path) or the reveal is caller-managed (the setup preview never mounts
    it at all), the existing SVG strokes do the entire job unchanged.
- Setup preview now defaults Flame Club, Sprout, and Cup to 5/5 (was a
  mixed 5/6/10) so every growth-card preview opens fully bloomed; Flame
  Club also dropped `FlameLayers`' own internal stage/count label, which
  duplicated the one line the caller (`PreviewCard` / `ProgramCardStatus`)
  already renders below the card.
- Redesigned `Wheel` and `ScratchCard` to match the Cup/Sprout/Flame Club
  pass below — the real physics-based spin and real SVG scratch-texture
  masking were already right, the gap was visual craft:
  - `Wheel` gains a static gold housing ring and hub (radial gradients,
    never rotate with the disc, like a real wheel's frame), gold wedge
    dividers instead of background-colored gaps, a small wax-seal dot
    marking each reward wedge near the rim (so win/lose reads as more
    than the emerald/rose color pairing), a static radial glare plus a
    restrained drop-shadow, and a gold-gradient SVG pointer replacing the
    flat CSS border-triangle.
  - `ScratchCard`'s cover gains a real foil texture (a metallic-fleck
    pattern plus one static diagonal sheen, masked under the same reveal
    strokes as the base gradient) instead of a flat two-stop gradient, an
    embossed card frame (inset highlight + drop shadow) instead of a
    plain border, and the same wax-seal dot marking a reward reveal.
- Redesigned the three "reward-mechanic" progress visuals — Cup, Plant/
  Sprout, and Flame Club — with hand-drawn SVG art replacing the previous
  flat-shape/lucide-icon placeholders, plus real stage-to-stage growth
  transitions (as opposed to plain crossfades):
  - `Cup` is now a 3/4-perspective "looking down into the mug" illustration
    (gradient-filled shell, elliptical rim, translucent rim-shadow, a
    hand-traced pitcher pouring milk at the penultimate stage, a latte-art
    flourish at Full) with one persistent coffee ellipse whose geometry and
    gradient stops are set per stage and left to the browser to interpolate,
    so the surface genuinely rises/widens in place and the espresso→latte
    tone blends continuously.
  - `Plant` now keeps growing across all 5 stages (previously froze after
    Leafing), with 5 persistent leaf slots (never swapped, so leaves don't
    flash/replace across stages) and, at the final stage, one of 4 flower
    types — tulip, daisy, sakura, or pansy — deterministically selected by a
    new optional `seed` prop (hashed, not random) so a given customer's
    flower stays the same across visits instead of changing on every reload.
  - `FlameLayers` replaces its stacked `lucide-react` `Flame` icons with a
    hand-built campfire (coal bed → coal mound+ghost-flames → candle lick →
    3-tongue fan → large lick with rising sparks/smoke), each stage its own
    gradient-stopped shape; Ember↔Spark and the Full-Campfire→Ember
    redemption jump crossfade in sync, while Small→Medium→Large instead
    holds the old flame at full size while the new one grows, only shrinking
    the old one away after a delay once the new one has visibly grown past
    it.
- `@merqo/ui` bumped to v0.22.1 (TS2742 declaration-emit fix): the activity
  table, admin programs list, and admin vendors list now render through the
  shared `DataTable` component instead of hand-rolled/shadcn-`Table` markup.
- Dark mode moved from pure OS-media-query CSS to a `.dark`-class-based
  approach (`@custom-variant dark`), now driven by `next-themes`'
  `ThemeProvider` (`src/app/layout.tsx`) — gives a manual Light/Dark/System
  control in the account menu (via `@merqo/ui` bumped to v0.18.0) on top of
  the existing OS-auto behavior. `src/app/globals.css`'s color tokens are
  unchanged, only the two `@media (prefers-color-scheme: dark)` blocks were
  converted to `.dark`/`.dark body` selectors.
- Bumped `@merqo/ui` to v0.20.0: the vendor stats page's tile now wraps the
  new shared `StatTile`/`DeltaPill` content instead of a fully local
  implementation — no visible change, loopkit's own `ElevatedCard` shell and
  value-above-label ordering are unchanged.
- Bumped `@merqo/ui` to v0.19.0: the theme control now sits behind a
  collapsed "Theme · {current}" submenu instead of three always-expanded
  radio options.
- The onboarding tour's "example card" progress text now renders the real
  `stampStrategy.progress()` output instead of a hand-copied "5 of 8
  stamps"/"3 more for a reward" — the hand copy had already drifted from
  the engine's real `N/M stamps` label format.
- Onboarding tour copy: no more em dashes, and two new steps (Activity,
  Stats) covering ground the tour skipped before. The first step now shows
  an example stamp-card preview.
- Brand theme: `globals.css`'s color tokens replaced with "Sealing Wax"
  (oxblood-crimson primary, antique-brass counter-tone), light and
  dark, replacing "Raspberry-Rose Punch & Gold" — same berry family,
  pushed darker/denser. Purely cosmetic — no component/behavior change.
- Bumped `@merqo/ui` to v0.16.0 and migrated `/dashboard/plan`'s feature
  comparison grid onto the shared `PlanComparisonTable` component (matching
  qkit's own migration onto the same component). Replaces the page's local
  `FEATURES`-rendering JSX + local `Cell` helper — same 2-tier (Free/Pro)
  visible output, including the "Loyalty programs" row's string cell values
  (`"1"`/`"∞"`). Also adds `--color-status-ready` (mapped to `--primary`) in
  `src/app/globals.css`, since the shared component's check icon hardcodes
  that token and loopkit had no order-status palette to supply it.
- Bumped `@merqo/ui` to v0.14.0 and switched the dashboard nav's "Switch
  products" submenu from a locally hardcoded kit list to the package's new
  `getSwitchKits("loopkit")` helper (backed by its centralized `KIT_FAMILY`
  registry). Same three kits, same URLs — a future new kit now only needs
  `KIT_FAMILY` updated once in `@merqo/ui`, not in every kit's own
  `dashboard-nav.tsx`.
- Expanded ESLint's sonarjs wiring from 2 hand-picked rules to the plugin's
  full `configs.recommended` set. Fixed every real finding in app code:
  nested-ternary/cognitive-complexity hotspots refactored into helper
  functions across ~14 files (including a real DRY fix unifying
  `dashboard/activity/page.tsx`'s duplicated render branches), super-linear
  regex patterns in schema tests tightened, unused imports/vars removed,
  and a component literally named `Error` (shadowing the global) renamed to
  `RouteError`. Scoped, documented rule-offs remain for cosmetic
  `Math.random()` use, test-file mock-chain nesting, and the two largest
  pre-existing complexity hotspots (`setup/page.tsx`, `setup/setup-form.tsx`)
  — tracked as follow-up debt, not silently suppressed.

- Display font switched from Bricolage Grotesque to Fraunces (the shared
  family display face — see
  `docs/business/2026-08-13-typography-family-standard.md`). qkit already
  used Fraunces; this brings loopkit in line with the rest of the family
  now that cross-kit SSO means vendors move between kits under one
  identity, so a per-kit display face reads as a seam rather than a
  feature. Body (Plus Jakarta Sans) and mono (IBM Plex Mono) fonts are
  unchanged. The brand-icon mark's font fallback also switched from the
  system sans-serif stack to the Georgia serif stand-in, matching
  Fraunces being a serif.
- Design pass from a completed frontend-design/impeccable critique:
  the counter page now leads with phone entry (the product's actual
  mechanic) instead of a full-width scan button pushing it below the
  fold on mobile; Benefits and FAQ gained the eyebrow/heading/divider
  pattern already used by How-it-works; the hero's stamp-card now
  pops its last dot on load; the stats bar chart was extracted into
  a shared `VisitsChart` component (was ~110 duplicated lines) and
  gained a baseline plus date labels; and the free-tier nav badge
  got a visible gold-tinted outline instead of being nearly invisible.
- Bumped `@merqo/ui` to v0.9.0. The landing page's sticky header
  (`src/components/landing/nav.tsx`) now delegates its outer shell to the
  new shared `LandingNav` component (`wordmark`/`end` slots), matching
  qkit's landing-header sizing exactly the same way `DashboardNav` already
  does for the dashboard header — no visible change to the wordmark, FAQ
  button, or sign-in/get-started controls. Also unified every `/dashboard`
  page onto one canonical `max-w-7xl` content container set at the layout
  level (`src/app/dashboard/layout.tsx`, matching qkit's `dashboard/layout.tsx`
  pattern) instead of each page picking its own (previously inconsistent)
  width — `profile`/`counter`/`plan`/`settings` still nest their own
  narrower wrapper inside that shared container, since those single-column
  forms genuinely read better constrained.
- Bumped `@merqo/ui` to v0.10.0 and wired its new `LinkComponent` prop
  (`LinkComponent={Link}`, `src/app/dashboard/dashboard-nav.tsx`) through to
  `DashboardNav` (which forwards it internally to the `AccountMenu` it
  composes — loopkit has no standalone `AccountMenu` usage). Dashboard nav
  and account-menu links now render as `next/link`'s `Link` instead of the
  package's default plain `<a>`, so clicking them is a client-side
  transition again instead of a full-page hard navigation — the root cause
  the `/api/tour-seen` `keepalive` workaround above was patching around
  the symptom of.
- Migrated onto the shared `@merqo/ui` component package (v0.8.1): the
  dashboard nav/account dropdown now composes `@merqo/ui`'s `DashboardNav`
  and `AccountMenu` (with loopkit's own Feedback/Get-help server actions
  wired through throw-adapters); `useAsyncAction`, `InfoTooltip`,
  `ImageUploader` (via a new `uploadLoopkitImage` adapter,
  `src/lib/image-upload-adapter.ts`), `DashboardTour`, and the profile
  page's two-column layout (`TwoColumnSections`) all now delegate to the
  shared package instead of hand-rolled local copies. `Section` keeps
  loopkit's own `ElevatedCard` shell via the shared component's `wrapper`
  render-prop, so the polished-card visual is unchanged. No user-visible
  behavior change; removes `FeedbackForm`/`SupportForm`/local
  `ImageUploader`/`InfoTooltip`/`tour.css` and the direct `driver.js`
  dependency (now only reached transitively through `@merqo/ui`).
- Deduplicated the per-route `bearerOk` bearer-secret check (previously copy-pasted into
  3 `src/app/api/merqo/*` routes) into a shared helper in `src/lib/merqo-auth.ts`, and the
  repeated Merqo-schema RPC-call boilerplate across `merqo-support.ts`/
  `merqo-vendor-feedback.ts`/`merqo-vendor-profile.ts` into a shared `callMerqoRpc` helper
  in `src/lib/merqo-rpc.ts`. No behavior change.
- Adopted templateCentral 5.13.0's mechanical comment-hygiene enforcement layer
  (live edit-time feedback, pre-commit warn, CI gate on added lines).
- Landing footer rebuilt to match qkit's exact single-row layout
  (wordmark, tagline, copyright, sign-in link as flex siblings), and the
  bottom call-to-action band above it removed — qkit's landing page never
  had one.
- Migrated git hooks from lefthook to husky — lefthook's unsigned
  `lefthook.exe` is unconditionally blocked by Windows Smart App Control on
  this machine; husky has no native binary. Same checks, same rigor.

- Login form migrated off raw `useState` + manual submit handlers with
  inline error text onto React Hook Form + Zod (a new `loginSchema` in
  `src/lib/schemas.ts`) with a `zodResolver`, matching qkit's login page
  pattern and the stack AGENTS.md already documents. Auth/server errors now
  surface via sonner toasts instead of an inline alert paragraph. The
  name+phone onboarding sub-flow keeps its own hand-rolled busy/error state
  rather than moving onto the same resolver, since it isn't a validated
  email/password form; all buttons still share one disabled state across
  both flows.

- **qkit-earn upsell copy overstated the stamp award as automatic.** The
  Pro upgrade prompt for earning stamps from qkit orders said a stamp is
  awarded "automatically" — the real flow is a claim link (the customer
  gets a link on their qkit order page and enters their phone number on
  loopkit's `/earn` page to collect it). Copy now describes the actual
  behavior.
- Flame Club now has 5 growth stages (Ember, Spark, Small Fire, Medium
  Fire, Full Campfire) instead of 3 — `flameStageFor` buckets progress
  evenly at 0/20/40/60/80% of the stamps required, mirroring how Plant/Cup
  already derive their 5 stages, and `FlameLayers` is redrawn with a
  woodpile base, a dim ember coal at the start, and a layered/colored
  flame cluster that grows through the later stages.
- Fill the Cup is redrawn: a single continuous rim outline instead of a
  floating ellipse, a saucer + pedestal foot for depth, a fixed (not
  brand-themed) coffee-color liquid palette that warms from dark espresso
  to caramel-tan latte as it fills, and a tulip-pour "done" flourish
  replacing the old two-circles-and-triangle shape.
- Sprout now restages so each of its 5 stages introduces exactly one new
  visual element instead of several overlapping across stages: the stem
  alone shoots up at Sprout (with a closed tip nub, no leaves yet), both
  leaf pairs arrive together at Leafing (stem height holds from here on),
  a small bud appears at Budding, and the bud opens into the full bloom at
  the final stage — fixing "Budding" being visually indistinguishable from
  "Leafing" before this change.
- Vendors can now choose a preset icon (gift, coffee, star, or heart) or
  their own profile photo to appear on each stamp instead of a plain dot,
  for plain-dot stamp cards. Picked from a new "Stamp mark" section on
  `/setup`, reflected immediately in its live preview, and shown the same
  way on the customer-facing `/c` card.
- Loyalty card visuals get their first animation-polish pass (see
  `docs/superpowers/specs/2026-07-25-loyalty-card-animation-polish-design.md`
  for the full design + research rationale — pure CSS, deliberately no new
  dependency, no three.js): a new shared `CardShell` wrapper
  (`src/components/card-shell.tsx`) gives every card type (stamp, flame,
  points, plant, cup, wheel, scratch, lucky) an idle holographic sheen and a
  capped pointer-tracking 3D tilt via one shared change in both `PreviewCard`
  (`/setup`) and `ProgramCardStatus` (real `/c` card); `LuckyBox` gets an
  idle shimmer (previously had no animation at all); `Wheel`'s settle
  transition now uses a "back-out" easing curve (slight overshoot, then
  rocks back) instead of a flat `ease-out`; `ScratchCard` plays a one-shot
  shine sweep across the revealed prize. All of the above are fully skipped
  under `prefers-reduced-motion`, matching the codebase's existing pattern.
- The dashboard account-menu's "Get help" item is no longer a plain
  `mailto:` link — it now opens a Sheet with `SupportForm`, letting a
  vendor pick a category (Program/cards, Customers, Pro plan, Something
  else) and write a message. Submissions go straight into the shared
  cross-kit `merqo.support_messages` inbox via a new `submit_support_message`
  RPC (`src/lib/merqo-support.ts`'s `submitSupportMessage`, same
  generic-over-caller's-client pattern as `merqo-vendor-feedback.ts`) —
  triaged from merqo's own cross-kit admin console, not a new loopkit
  `/admin` page; no new loopkit-side table or migration needed since there
  was no prior local support-message store to backfill.
- `FeedbackForm`'s NPS score picker and comment field now use shadcn
  `ToggleGroup`/`Textarea` instead of hand-rolled radio buttons and a plain
  `<textarea>`, matching `SupportForm` and qkit's equivalent component. No
  behavior, copy, or schema change.

- Vendor NPS feedback (the dashboard's "Share feedback" sheet) now submits
  into the shared cross-kit `merqo.vendor_feedback` table via a new
  `submit_vendor_feedback` RPC, instead of loopkit's own local
  `loopkit.feedback` table. `loopkit.feedback` stops receiving new rows —
  existing rows were one-time backfilled into `merqo.vendor_feedback`
  (migration `0030`) so no historical feedback is lost. Implemented via
  `src/lib/merqo-vendor-feedback.ts`'s `submitVendorFeedback`, mirroring
  `merqo-vendor-profile.ts`'s existing generic-over-caller's-client RPC
  pattern. No user-facing change to the feedback form itself; the
  SECURITY DEFINER RPC (not app code) is the new authorization boundary,
  writing `auth.uid()` as `vendor_id` itself rather than trusting a
  passed-in value.
- Lucky Tap now renders its own "tap for a surprise" mystery-box visual
  (`LuckyBox`) instead of sharing the generic stamp-dots counter with real
  stamp/plant cards. This changes the **live customer-facing card** (`/c`)
  for any vendor with an active Lucky Tap program today — not just the
  `/setup` preview — via a new `kind: "lucky"` engine `ProgressView`
  (`visitsSinceWin`/`pityCeiling`) in place of the old `kind: "dots"` shape.
  The `/setup` preview's win/lose pill now also fires on Lucky Tap ticks,
  reusing the same pill Wheel/Scratch already show (Lucky Tap does not get
  the reveal-animation delay those two do — its tap stays instant).
- `/setup`'s live preview for Chance Card (Wheel/Scratch) program types now
  plays a reveal animation when showing the rolled result: the Wheel visibly
  spins in place, or the Scratch Card displays animated scratch-mark strokes
  sweeping across the cover, while the result is held back for ~1.4 seconds
  (a new "revealing" phase); the win/lose signal now appears in sync with the
  animation completing, replacing the instant snap-to-result. Presentation-only
  for the preview — does not affect when or how the real chance roll happens
  for customers (still server-side at scan time). Implemented via
  `usePreviewAnimation`'s new revealing-phase hold, `Wheel`'s previously-unused
  `spinning` prop wired up, `ScratchCard`'s `scratching` state, and new
  `@keyframes scratch-stroke-sweep` in `globals.css`.
- `/setup`'s Chance Card (Wheel/Scratch) Basics segment editor now displays
  live win-chance percentages: an "Overall win chance: NN%" summary above the
  segment list, and an "≈NN%" badge next to each segment's weight input.
  Implemented via new pure helpers `segmentWinPercent`/`overallWinPercent` in
  `src/lib/program-config.ts` (using the same weight math that `chance.ts`'s
  `pickSegment` uses internally to determine winners). The weight input itself
  is unchanged — this display is additive, letting vendors see actual odds
  instead of raw weight numbers.
- `/setup`'s Basics/Rules copy trimmed to one short line per field; longer
  rationale or edge-case explanations (head-start's completion-lift claim,
  the wheel/scratch odds-weight meaning, how card-expiry differs from
  reward-expiry) moved into a new tap-to-open `(i)` info tooltip
  (`InfoTooltip`, `ui/popover.tsx`) instead of a second paragraph or a
  hover-only native `title` attribute, which never worked on mobile.
- Theme rewritten from "Mulberry & Gold" to "Raspberry-Rose Punch & Gold" —
  a deep-research pass (BMC Psychology 2025; Royal Society Open Science
  2023, both adversarially verified) found brightness and saturation, not
  hue family, are the dominant drivers of whether a color reads as
  "rewarding"/"celebratory" vs. "moody," and that darkness itself isn't
  disqualifying, only darkness combined with low saturation. `--primary`
  moves from a dark, desaturated magenta-plum (`oklch(0.4 0.12 350)`
  light / `oklch(0.63 0.15 350)` dark) to a substantially brighter, more
  saturated raspberry-red (`oklch(0.6 0.19 15)` light /
  `oklch(0.68 0.17 15)` dark) — warmer and clear of qkit's ember hue range
  (~45-60°). Dark mode's canvas stays genuinely dark (not just lightened)
  but warmly tinted, with the brightness/saturation the "celebratory" read
  depends on concentrated in `--primary`/`--ring`, matching how real
  gamified-reward products (Duolingo) pair a bright saturated core hue with
  a bold accent rather than a dark muted one. `--destructive`'s hue nudged
  27°→32° to stay clearly distinct from the new, much-closer primary hue.
  The gold reward accent is unchanged. The favicon/brand-icon
  (`src/lib/brand-icon.tsx`, `BRAND_MULBERRY` renamed `BRAND_RASPBERRY`)
  and the root `global-error.tsx` fallback (hand-converted hex, can't use
  CSS variables) both updated to match.
- App-wide UI-UX consistency pass: dashboard sub-pages (stats, customers,
  activity, plan, settings), the admin console, and the auth forms now use
  the `ElevatedCard`/`Section` visual language introduced for
  dashboard/setup/profile — presentational only, no behavior or copy
  change. Fixed the activity filters wrapping awkwardly on narrow phones
  (fields now stack full-width below the `sm` breakpoint). Rebuilt
  `/earn`'s customer-facing form onto shadcn components (previously the
  one hand-rolled, unstyled form in the app), with new test coverage.
- Auth code (`src/lib/auth.ts`, `src/app/login/actions.ts`, and the
  login/reset-password UI) moved into `src/features/auth/` — a pure
  code-location migration, no behavioral change. External consumers now
  import from `@/features/auth`.
- Card-check code (`src/app/c/actions.ts`, `check-form.tsx`,
  `program-card-status.tsx`, `status-state.ts`) moved into
  `src/features/card-check/` — a pure code-location migration, no
  behavioral change. `src/app/c/page.tsx` now imports `CheckForm` from
  `@/features/card-check`.
- Sprout (Plant) and Fill the Cup (Cup) progress visualizations now grow
  smoothly and continuously between visits instead of snapping to each new
  stage: Cup's liquid-fill transition widens from 500ms to 1600ms, Plant's
  stem now animates via a `scaleY` transform (previously it didn't animate
  at all — its old resized-`<line>` approach used non-CSS-animatable
  endpoint attributes), leaf pairs fade in one at a time without
  repositioning already-placed leaves, and both components' final-stage
  treat (bloom / latte-art) fades and scales in instead of popping. Purely
  visual/timing — no prop or behavioral changes, so this applies wherever
  these components render (`/setup`'s live preview, the vendor's
  serve-customer stamp screen, and the customer's `/c` card view).
- Dashboard: the vendor's program card is now tappable anywhere to open its
  counter page, replacing the separate "Open Counter" button. The pencil
  edit link stays independently tappable. A small chevron signals the card
  opens something.
- `/setup` no longer shows the "Your programs" management list alongside
  the create form (or any other action view) — bare `/setup` is now a
  clean create/upsell page, and the list moved behind a new
  `/setup?manage=1` view reached via a new "Manage your programs" link.
- `/setup`'s card-type picker now groups its 8 styles into 4 families
  (Stamp Card, Growth, Points Club, Chance Card) with a style sub-step,
  instead of one flat grid of 8 tiles. Flame Club moved from Stamp Card
  into a new Growth family (alongside Sprout and Fill the Cup); Points Club
  became its own single-style family (previously sharing Stamp Card); Lucky
  Tap moved from a standalone family into Chance Card (grouping the three
  random-draw-per-visit mechanics: Wheel, Scratch, Lucky Tap). Purely a
  picker UI change — every family/style combination still saves the exact
  same `type`/`variant` pair as before (e.g. Stamp Card → Dots still saves
  `type=stamp, variant=dots`; Growth → Flame still saves
  `type=stamp, variant=flame`), so existing programs and the engine are
  unaffected.
- New shared `Section`/`ElevatedCard` primitive (rounded corners, soft
  lifted shadow, icon-badge header) replaces the plain `Card`-based blocks
  on profile settings, the dashboard, and `/setup`'s create-card form.
  Deliberately not qkit's scalloped "kitchen ticket" look — that's
  food-stall-specific branding qkit owns; loopkit borrows only the
  spacing/hierarchy pattern.
- Dashboard: the Shop QR block and "Scan a customer" button are now a
  side-by-side quick-actions row instead of two stacked full-width blocks
  (stacks back to full-width on mobile), and the program grid now has a
  "Your programs" heading.
- `/setup`'s live preview now docks in a sticky side column on desktop
  instead of scrolling away while filling in a long Rules section (e.g.
  the Wheel/Scratch segment editor); the type picker, Basics, and Rules
  cards become one flowing main column instead of a 2-column split.
- Stall name now reads from and writes to the shared `merqo.vendor_profile`
  table (matching qkit's own cutover) instead of the local
  `loopkit.vendors.name` column — social links already worked this way.
  Mobile burger menu moved to the left of the header (next to the wordmark,
  matching qkit) instead of next to the account avatar, and gained a
  tap-away scrim. The program-switcher dropdown on Stats/Customers/Activity
  now renders below the page header instead of above it.

### Removed

- The `/login` page's "Continue with name & phone" vendor onboarding option
  — an anonymous-Supabase-session sign-in path unique to loopkit (every
  sibling kit ships only Google OAuth + email/password) with no account
  recovery story for what is a business owner's primary sign-in, not a
  disposable customer flow. `/login` now matches qkit's reference login
  pattern exactly.
- Per-IP rate limiting (`src/lib/rate-limit.ts`, `@upstash/ratelimit`,
  `@upstash/redis`) on the public `/c` card-check and `/earn` claim actions —
  never provisioned in production (fail-open, so it was a no-op), decided
  not worth the added dependency + config surface.

### Note

- `src/app/admin/health-badge.ts` deliberately keeps its shadcn `Badge`
  variants rather than adopting `@merqo/ui`'s `StatusBadge`. A cross-kit
  sweep had flagged it as a duplicate; it is not. `StatusBadge` is a
  dot-and-pill chip that deliberately is not a `Badge` wrapper, and the
  `gold` variant here is loopkit's reward motif. Converting would change
  the look and drop a brand token, not remove duplication.
