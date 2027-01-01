# lib

## Purpose

Domain logic and infrastructure for LoopKit: program/card/customer CRUD,
the stamp/points/lucky-reward engine dispatch, stats, admin aggregation,
Supabase clients, and the HTTP contract with merqo (metrics + vendor
profile/status).

## Contents

- `with-logging.ts`: `withLogging`, the route-handler wrapper that logs method, path, status, duration and request id, never query strings, headers or bodies.
- `account-menu-config.ts` — `ACCOUNT_MENU_HELP` and `submitAccountFeedback`: the Get help / Feedback wiring for `@merqo/ui`'s `AccountMenu`, throw-adapting `submitSupportMessageAction`/`submitFeedbackAction`; shared by the dashboard header and the landing nav so they cannot drift
- `account-menu-config.test.ts` — message-to-body mapping, the `other` category fallback, nps default and thrown action errors
- `landing-account.test.ts` — signed-out null, shared stall-name mapping, scoping and fallbacks, the own-row scoping and the email fallback
- `landing-account.ts` — `getLandingAccount`: the signed-in viewer as a `NavUser` (`toNavUser` with the shared `merqo.vendor_profile` stall name, the dashboard source, read by a service-client select scoped to the viewer id that never creates a row; falls back to the auth user name on any failed read); reads the viewer's own `vendor_id` row (not relying on RLS alone) and skips `requireVendor`, which would redirect a visitor who has not yet accepted the legal terms
- `activity.ts` — `mapActivityRow` (pure event→row classifier, including the `'adjust'` kind's `"Adjusted ±N"` label and its `reason` from the event payload) and `listActivity` (paginated, filterable vendor activity feed across programs, optional `phone` narrowing for a single customer's history, fetches `limit+1` rows to detect a next page)
- `admin-audit.ts` — `recordAudit(actorId, action, targetId, detail)`: best-effort append to `loopkit.admin_audit` (migration `0003`) via the service-role client, logging (never throwing) on an insert failure; used by `POST /api/merqo/vendor-provision`, which has no signed-in admin and instead passes the provisioned vendor's own id as `actorId` with `detail.actor: "merqo_system"` as a documented sentinel
- `admin-activity.ts`: `listActivity`: one newest-first page of `admin_audit`, filtered and counted in SQL, with program and vendor names and links, actor emails and an allowlisted detail line; null when it cannot be read
- `admin-manifest.ts`: `admin` (`defineAdmin`: the Programs section and the staff capabilities with their risk) and `LEGACY_ACTIONS`, the other names the audit log holds
- `admin-runner.ts`: `runAdminAction`, the `createAdminAction` runner every staff write goes through
- `admin-data.ts`: service-role reads for the `/admin` console: `listProgramsOverview`, `listProgramStats` (the same without emails), `readShopNames`, `recentActivity`, `getProgramDetail`; `recentActivity` also names each event's program, vendor and stall; resolves vendor email via `listAllUsers()` (`list-all-users.ts`)
- `admin-stalls.ts`: `readStallNames`, a plain service-role select on merqo's `vendor_profile` (never `getOrCreateVendorProfile`, which creates rows), reporting a failed read instead of throwing; `vendorHref`. Local Supabase does not expose the `merqo` schema, so locally the admin vendor pages say stall names could not be loaded
- `load-failed.ts`: `loadFailed`, a page's catch for a failed load that lets `notFound` and redirects through
- `admin-vendors.ts`: `listVendors` (one page of program owners, with cards and events read for that page only to count quiet programs) and `loadVendor` (one vendor's rows only) for the admin vendor pages
- `admin.ts` — `isAdmin`/`requireAdmin`: admin membership check via the `admins` table (RLS-gated) and a 404-on-fail gate for `/admin` routes and actions
- `brand.test.ts` — unit tests for `loopkit`'s `loopkitIcon`: renders the "L" letter on the raspberry background/blush foreground, and scales `fontSize`/`borderRadius` proportionally to the requested size
- `brand.ts` — `loopkitIcon(size)`: binds LoopKit's "L" monogram, colours, serif font and corner radius to `@merqo/ui`'s `brandIcon`, rendered by `src/app/icon.tsx`/`apple-icon.tsx` via `next/og`'s `ImageResponse`; `BRAND_RASPBERRY`/`BRAND_BLUSH` hex constants approximate the "Sealing Wax" theme's OKLCH tokens
- `cards.ts` — `listCards` (the signed-in vendor's cards for one program, optional phone search, most-recently-updated first), `activeCardCountsByProgram` (cards touched in the last 30 days, counted per program, for the Counter's default-program pick), and `programCardCount` (exact `count(*)` of one program's cards, one row per customer, backing the setup form's edit-impact confirmation)
- `customer-segments.ts` — pure filtering and ordering for the vendor-wide Customers list: `customerSegments`/`filterBySegment` (all / ready / new / lapsed as independent views), `sortCustomers` (recent / away / progress), `segmentCounts` (one-pass chip counts), and `parseSegment`/`parseSort` which validate an untrusted query value against a fixed allowlist and default otherwise
- `ilike.ts` — `escapeLike` / `containsPattern`: escape backslash, `%` and `_` so phone search text matches literally in `.ilike()` (used by `customers.ts` and `cards.ts`)
- `customers.ts` — `aggregateCustomers` (pure phone-keyed merge of customers+cards across programs; takes a `programsById` map of `{ name, stampsRequired }` and derives `firstSeenAt`, `rewardReady`, `bestGap`, and the most-recently-touched card's `recentProgramId`/`recentProgramName` per row), `listAllVendorCustomers(q)` (unpaged read of every matching customer through the same aggregate path; backs segment counts, segment filters and the away/progress sorts), `listVendorCustomers({ q, cursor, limit = 50 })` (impure shell, RLS-scoped; keyset-pages customers by `last_seen_at` desc then `phone` asc with a Zod-validated opaque cursor and returns `{ rows, nextCursor }`, reading cards only for the page's phones; tested in `customers.paging.test.ts`, whose in-memory `like` emulator treats a backslash-escaped char, including a trailing lone backslash, as a literal to match Postgres `LIKE`), `getCustomerDetail(phone)` (one customer's name/last-seen plus every card they hold across the vendor's own programs, backs `/dashboard/customers/[phone]`), and `getMarketingConsentStatus(phone)` (latest RLS-scoped `marketing_consents` row, tested in `customers-marketing-consent.test.ts`)
- `marketing-consent.ts`: `MARKETING_CONSENT_VERSION`, `marketingConsentText(shopName)` (the consent wording: names the shop, SMS/WhatsApp/Telegram and the number) `marketingOptedIn(formData)` and `shownShopName(formData)` (the posted `marketing_shop`); bump the version on any wording change
- `shop-name.ts`: server-only `getShopName(vendorId)`: the shared merqo stall name, or null on a blank name or merqo failure; only call it for a vendor id already known to exist. `shownConsentWording(vendorId, shownShop)` rebuilds the wording the customer saw, or returns null when that name no longer matches
- `engine/`
- `entitlement-cache.ts`: `isPaidEntitlement(row, now)`: pure check that a cached merqo entitlement is `paid` and not past `valid_until`; mirrors `loopkit.is_pro` so a lapsed plan stops counting without a new push
- `expiry.ts` — `isCardExpired`: pure day-elapsed check against a card's cycle start and the program's `expiry_days`
- `image-upload-adapter.test.ts` — vitest tests: `uploadLoopkitImage` uploads to the given bucket/path and returns the public URL, throws when the storage upload fails
- `image-upload-adapter.ts` — `uploadLoopkitImage`: `@merqo/ui`'s `ImageUploader.onUpload` implementation, wrapping the app's own Supabase Storage upload call (a plain function, not a factory — `@merqo/ui` builds the object path internally from `pathPrefix`, so there's nothing vendor-scoped left to bind at creation time)

- `legal-gate.ts` — `checkLegalAcceptance(email)`: is this vendor's terms/privacy acceptance current with `@merqo/ui`'s `LEGAL_VERSIONS`? LoopKit owns no acceptance record — merqo does — so the real check is a bearer-authed `GET ${MERQO_BASE_URL}/api/merqo/legal-status`, cached in `loopkit.legal_check_state` (migration `0044`) for a 5-minute TTL via the service-role client; fails closed (`false`) on a missing `MERQO_CUSTOMER_SECRET` or a stale accepted version. When merqo gives no definitive answer (unreachable, non-2xx or malformed body), a cached "current" less than 24 hours old still passes; otherwise that fails closed too. `requireCurrentLegalAcceptance(email)` is the page/layout guard companion: `redirect("/legal/accept")` when the check fails, a no-op when `email` is falsy (test: `legal-gate.test.ts`) It also exports `merqoBaseUrl()` (`MERQO_BASE_URL`, default `https://www.merqo.io`), which `src/app/dashboard/plan/page.tsx` reuses to fetch the plan catalog.
- `list-all-users.ts` — `listAllUsers`: paginates `supabase.auth.admin.listUsers()` (1000/page) to completion, mirroring a single call's `{data, error}` shape; shared by `admin-data.ts` and the `vendor-status` route, both of which independently made the same page-1-only mistake before this was extracted
- `loyalty.ts` — `rewardReady`: one-line pure check that a stamp count has met the program's requirement
- `merqo-customer-notify.ts` — `postMerqo(path, body)` is the shared bearer-authed, 3 s timeout POST, returning `null` when merqo is not configured. `notifyCustomerByPhone(vendorId, phone, message)`: fire-and-forget `POST ${MERQO_BASE_URL}/api/merqo/notify-customer` in merqo's `phone` lookup mode (never `notify_ref` — LoopKit's redemption event has no prior connect-token round), bearer `MERQO_CUSTOMER_SECRET`, `AbortSignal.timeout(3000)`; no-ops when either env var is unset, and catches/logs (never throws) a non-2xx response, a timeout, or a network error. `notifyVendor(vendorId, message)` is a sibling export, same shape, posting to `POST ${MERQO_BASE_URL}/api/merqo/notify-vendor` — the Phase A2 replacement for LoopKit's own retired Telegram bot, called by `redeemAction`'s vendor alert (test: `merqo-customer-notify.test.ts`)
- `merqo-vendor-telegram.ts`: the vendor's shared Telegram connection. `getTelegramLinkStatus` (`vendor-connect-status`; any failure is `"unknown"`), `mintTelegramDeepLink` (`vendor-connect-token`, `kit_slug: "loopkit"`), `sendTestMessage` (fixed text to merqo's `notify-vendor`; `sent`, `not_linked` or `failed`) and `unlinkTelegram` (service-role delete of the `merqo.vendor_telegram` row, so pass only the signed-in vendor's id). Test: `merqo-vendor-telegram.test.ts`.
- `merqo-auth.ts` — `bearerOk(request, envVarName)`: shared constant-time Bearer-token check against a named env var, used by every `/api/merqo/*` route handler (`MERQO_METRICS_SECRET` for the read/reporting routes, `MERQO_PROVISION_SECRET` for the write route); `provisionBearerOk` is a thin wrapper pinned to `MERQO_PROVISION_SECRET` (test: `test/lib/merqo-auth.test.ts`)
- `merqo-rpc.ts` — `callMerqoRpc<TArgs, TReturn, Db, SchemaName>`: shared `.schema("merqo").rpc(...)` call plumbing (cast the caller's typed client across schemas, call, throw with RPC name + Postgres error message on failure) used by `merqo-support.ts`, `merqo-vendor-feedback.ts`, and `merqo-vendor-profile.ts` — each still owns its own Args/Return type mirror and public function signature, only the RPC-call mechanics are shared
- `merqo-vendor-profile.test.ts` — vitest tests for `getOrCreateVendorProfile`: asserts the `.schema("merqo").rpc(...)` call shape and that a Postgres error is rethrown with context
- `qkit-booths.ts` — `listVendorQkitBooths`/`pricedMenuItems`: reads the vendor's own `qkit.booths` (cross-schema, filtered by `vendor_id`) and their priced menu items for the qkit reward "Free item" setting; qkit re-validates booth and item at issue time.
- `merqo-vendor-profile.ts` — `getOrCreateVendorProfile`/`patchVendorProfile`: hand-written mirror of merqo's cross-schema RPC contract, generic over the caller's own `Database`/schema so `"loopkit"`-scoped clients type-check, calls through `merqo-rpc.ts`'s `callMerqoRpc` for the cross-schema RPC; `patchVendorProfile` is the write path used by the profile page's social-links save
- `merqo-vendor-feedback.ts` — `submitVendorFeedback`: hand-written mirror of merqo's cross-schema `submit_vendor_feedback` RPC contract, generic over the caller's own `Database`/schema so `"loopkit"`-scoped clients type-check; calls through `merqo-rpc.ts`'s `callMerqoRpc`; the write path used by `actions/feedback.ts` in place of a local insert
- `merqo-support.ts` — `submitSupportMessage`: hand-written mirror of merqo's cross-schema `submit_support_message` RPC contract, generic over the caller's own `Database`/schema; calls through `merqo-rpc.ts`'s `callMerqoRpc`; the write path used by `actions/support.ts` for the Get-help Sheet.
- `merqo-vendor-status.test.ts` — vitest tests for `resolveVendorStatus`: active/free, active/pro, case-insensitive email match, inactive-no-user, inactive-no-program cases
- `merqo-vendor-status.ts`: `resolveVendorStatus`: pure lookup mapping an email + auth-user list + program/pro vendor-id lists to `{active, plan}`, since neither `programs` nor `vendor_entitlements` carries an email column
- `metrics.ts`: `isWonVisit` (pure) and `computeLoopkitMetrics`: maps LoopKit's stamp-card domain onto merqo's QKit-shaped metrics payload (programs→vendors, stamp/visit events→orders, paid unexpired entitlements→pro vendors, no revenue/GMV in v1)
- `merqo-entitlement-contract.ts`: `entitlementPayloadSchema`: Zod wire contract for merqo's entitlement push, copied verbatim from merqo; keep the two in step
- `merqo-vendor-metrics.ts` — `sevenDayWindowStart` (Singapore days) and `buildVendorMetrics`: pure helpers behind `GET /api/merqo/vendor-metrics`
- `merqo-vendor-activity.ts` — `computeVendorActivity`: pure, rolls up one vendor's programs/cards/stamp events into the `{active, plan, status, metrics, lastActivityAt}` shape `GET /api/merqo/vendor-activity` returns; `status` is always `null` (LoopKit has no per-vendor health concept yet)
- `money.ts` — `rewardCostCents`: form dollars to `programs.reward_cost_cents` via `@merqo/ui`'s `dollarsToCents`; blank stays `null`, zero stays `0`
- `db-types/functions.ts` carries the `customer_erase(p_vendor, p_phone, p_token)` RPC from migration `0065` (boolean result).
- `rate-limit.ts` — `allowAnonymousAction(action, phone)`: per-IP (30/min, skipped without a trusted IP header), per-(phone, IP) (5/min) and per-phone (20/min) fixed-window limiter with SHA-256 hashed keys for anonymous customer actions via `loopkit.check_rate_limit`; fails closed on any error. `allowVendorAction(action, vendorId, limit, windowSeconds)` is the signed-in per-vendor bucket (used for stamp QR minting). `clientIp` reads `x-vercel-forwarded-for` then `x-real-ip`, never raw `x-forwarded-for`
- `customer-proof.ts` — the vendor-scoped HttpOnly card cookie (`loopkit_customer_<vendor>`) plus the device marker (`loopkit_device_<vendor>`, HMAC-SHA256 of vendor and token with `STAMP_QR_SECRET`). `readDeviceProof(vendorId)` returns the token only when both match; use it wherever a card opens without a typed phone. With a missing or short secret no marker is written and `readDeviceProof` returns null. `listDeviceProofs()` returns up to 20 shops whose marker matches, for the saved-cards list on `/c`. `customer-proof.test.ts` covers it.
- `saved-card.ts` — `readSavedCard(vendorId, admit?)`: server only. The holder phone and token of the card saved on this browser for a shop, only when `readDeviceProof` passes. `admit` rate limits on the token before the phone lookup. A failed lookup throws rather than reading as no saved card. Used by the saved-card auto-open and the one-tap claim on `/earn`; tested in `saved-card.test.ts`
- `phone.ts` — `normalizePhone`: validates an SG mobile number (starts 3/6/8/9, 8 digits) and returns E.164 `+65…`; `redactPhones`: replaces every phone-like number (8 to 15 digits) in free text with `[phone removed]`, leaving plain dates and UUIDs, for audit reasons (on write, and again when the activity log shows them); `maskPhone`: vendor-facing partial mask for dashboard lists (keeps the first 4 local digits, masks the rest), also used for the auto-opened card on /c
- `program-config.ts` — pure, server-import-free program config builders: `buildPlantConfig` (5-stage growth/decay config from a single visits-to-bloom knob, stage names "Empty/Sip/Half Full/Nearly Full/Full" for the cup variant — the 50%-threshold stage was previously mislabeled "Quarter Full") and `buildChanceConfig` (wheel/scratch segment config with fresh per-segment ids, threading each segment's optional vendor-picked `color` through, plus an optional 5th `scratchCoverStyle` argument — applied only when `variant === "scratch"` — for the vendor's chosen cover material); kept free of `next/headers` so client bundles (`preview-state.ts`) can import it directly; `segmentWinPercent`/`overallWinPercent` (pure, same weight math `chance.ts`'s `pickSegment` uses internally) surface a segment pool's actual win odds as percentages for the Basics segment editor; `segmentInputSchema` validates an optional `color` as a `#rrggbb` hex string; `pointsCatalogItemInputSchema`/`PointsCatalogItemInput` (Points Club's catalog-item shape, no `id` — assigned server-side like Wheel/Scratch segments). Re-exports `ScratchCoverStyle` (`"foil" | "wax" | "ticket"`, from `engine/chance.ts`), `StampVisualStyle` (`"dots" | "seal" | "ink" | "punch" | "charm"`, from `engine/stamp.ts`), and `PointsRedemptionMode`/`PointsOffsetRate` (from `engine/stamp.ts`) so client-safe consumers like `preview-state.ts` and `setup-form.tsx` don't need to reach into the engine layer directly
- `program-health.ts` — `programHealth`: pure triage label ("new"/"quiet"/"active") from a program's customer count, age, and last-activity timestamp
- `stamp-token.ts` — HMAC-SHA256 signed, 90-second counter stamp codes (`signStampToken`, `verifyStampToken` with `timingSafeEqual`); secret from `STAMP_QR_SECRET` (missing or short throws; callers catch it). `stamp-token.test.ts` covers round trip, expiry, tampering and a wrong secret.
- `program.ts` — `Program`/`SaveProgramInput` types, `programInputSchema`/`saveProgramSchema` (discriminated-union Zod schema per program type — the stamp variant's `birthday_bonus_enabled` is the only per-type-plus-edit-only field, wired by `src/app/setup/actions.ts`'s `updateExistingProgram`, not `createNewProgram`'s `create_program` RPC; the scratch variant's own optional `scratch_cover_style` field, `z.enum(["foil", "wax", "ticket"])`, is scratch-only — absent from the wheel branch; the stamp variant's own optional `stamp_style`/`stamp_color` fields — `z.enum(["dots", "seal", "ink", "punch", "charm"])` and a `#rrggbb`-only hex — are free-tier-gated: only `dots` and the default color save without Pro, see `canUseStampStyle`/`canUseColor` below; the stamp variant's own optional `redemption_mode`/`catalog`/`offset_rate_points`/`offset_rate_dollars` fields, points-only; the stamp variant's own optional `reward_cost_dollars` field (a dollars input, coerced, `>= 0`) which `updateExistingProgram` converts to `programs.reward_cost_cents` on edit only — `Program` carries the read-back `reward_cost_cents`, also in `PROGRAM_COLUMNS`), `buildProgramFields` (passes `data.scratch_cover_style` through to `buildChanceConfig` for scratch programs, `undefined` for wheel; passes `data.stamp_style`/`data.stamp_color` straight into the stamp branch's `config`; assigns each catalog item a fresh id server-side and computes `stampsRequired`'s now-synthetic fallback — max catalog cost, or the offset rate's `points` — rather than trusting whatever the now-hidden form field submitted), `listPrograms`/`getProgramById`/`currentProgram`, `Entitlement`/`getEntitlement`/`canCreateProgram`/`canPrepProgram` (free vs. pro tier caps: program count, plus `allowedFamilies`/`allowedStampStyles`/`customColor`/`showBranding`) and `canUseFamily`/`canUseStampStyle`/`canUseColor` (pure checks against those fields, enforced in `src/app/setup/actions.ts`'s `mechanicGateError` on every create/edit/change-type/prep; free tier is stamp/dots/default-color/branded-poster only), `isPro`, `applyDueCutovers` (lazy scheduled-retirement cutover), `getProgram` (transitional single-program shim), `VoucherLookup`/`getVoucherByToken` (owner-gated read for the `/dashboard/redeem-voucher` scan-confirm screen, via the `voucher_by_token` RPC)
- `program-edit-impact.ts` — `isProgressAffecting` / `describeEditImpact`: pure comparison of a program's before/after `stamps_required` and `reward_text`, and the plain-language lines the setup form shows a vendor before saving a goalpost-moving edit
- `referrals.ts` — `referralLink` (pure `/c?v=<vendorId>&ref=<code>` builder) and `listReferralHosts` (impure shell, RLS-scoped read of the signed-in vendor's `loopkit.referral_hosts` rows, most recent first) backing `src/app/dashboard/referrals/`
- `schemas.ts`: `supportMessageSchema`/`SupportMessageInput` (category enum + 1-2000 char body) and `SUPPORT_CATEGORY_LABELS`, the shared Get-help validation/labels used by `actions/support.ts` and `dashboard-nav.tsx`'s `@merqo/ui` `HelpSheet` wiring
- `stamp-mark.ts` — `resolveStampMark(view, vendorAvatarUrl)`: pure resolver converting the engine's `ProgressView` dots variant (vendor's chosen mark mode/preset) and vendor avatar URL into the concrete `StampMark` value `StampDots` renders; shared by `/c` and `/setup` live preview so both resolve marks identically
- `stats.ts` — public entry for vendor metrics; re-exports the stats modules below so `@/lib/stats` imports (and test mocks) stay stable
- `stats-types.ts` — `ProgramStats`, `MechanicStats` (imported from `stats-types` directly), `OverviewCard` and the `StatsEvent`/`StatsCard` row shapes shared by the stats modules
- `stats-metrics.ts` — pure event/card helpers: `classifyActivity`, `pctChange`, `bucketVisitsByDay`, `avgDaysBetweenVisits`, `returnRate90d` (the "% come back" headline, `null` when there is no 90-day-active card), `regularsGoneQuiet`, `cardsNearReward`, `sgtMonthStart`, `countRegulars`, `countNewThisMonth`
- `stats-compute.ts` — pure aggregation: `computeCardStats` (the `ProgramStats` pipeline), `mechanicLabel` and `computeMechanicBreakdown`
- `stats-queries.ts` — Supabase-backed readers: `getProgramStats`, `getVendorStats`, `getVendorOverviewInputs`, `getVendorMechanicBreakdown` and `countExpiredVouchers`; RLS scopes every read to the signed-in vendor
- `supabase/`
- `tour-prefs.test.ts` — vitest tests for `stampTourSeen`: upserts `tour_seen_at` scoped to `vendor_id` (including a vendor with no `vendors` row yet), and logs (never throws) on an upsert error
- `tour-prefs.ts` — `stampTourSeen(supabase, vendorId)`: the single upsert (`vendors.tour_seen_at = now()`, scoped to `vendor_id = auth.uid()` via the `vendors_own` RLS policy) shared by `src/app/api/tour-seen/route.ts`'s client-fired `POST` and `src/app/dashboard/layout.tsx`'s own durable server-render stamp — best-effort, logs (never throws) on failure. Upsert, not update: `loopkit.vendors` is created lazily, so a vendor who never visited `/profile` has no row yet and an update would silently persist nothing
- `types.ts` — type-only re-export of `db-types/` (`Database`, `Json`, `SocialLinks`, the consent and entitlement unions), so `@/lib/types` imports stay stable
- `db-types/` — the hand-written `Database["loopkit"]` mirror of `supabase/migrations/`, split into table groups, RPC signatures and shared types (see its README for how to update or regenerate)
- `utils.ts`: `MS_PER_DAY` constant, general-purpose formatting/shared helpers
- `vendor.ts` — `stallNameSchema`, `getVendorProfile`/`saveStallName`: the vendor's stall name, read from and written to the shared `merqo.vendor_profile` table (local `vendors.name` is only a lazy-create seed value)

## Connectivity

`engine/` holds the pure per-program-type strategy implementations
(`stamp`/`lucky`/`plant`/`chance`), dispatched via `engine/index.ts`'s
`applyVisit`/`getProgress`; `program.ts` and `program-config.ts` build the
`config` blobs those strategies consume. `supabase/` provides the three
client factories (`client.ts` browser, `server.ts` cookie-backed + service,
`middleware.ts` session refresh) that every other file in this folder
depends on for reads/writes, all pinned to `db: { schema: "loopkit" }`
matching `types.ts`'s `Database` shape. `activity.ts`, `cards.ts`,
`customers.ts`, `stats.ts`, and `program.ts` are the vendor-facing RLS-scoped
data layer; `admin.ts`/`admin-data.ts` mirror the same tables via the
service-role client for the cross-vendor `/admin` console.
`list-all-users.ts` is shared by `admin-data.ts` and the `vendor-status`
route handler, the two service-role callers of `auth.admin.listUsers()`.
`referrals.ts` is read by `src/app/dashboard/referrals/page.tsx` and its
`referralLink` builder is reused by `src/app/dashboard/referrals/actions.ts`
so a freshly created host's link is built identically to an existing one's;
the actual referral-crediting logic lives in the `vendor_join_referred`/
`apply_referral_credit` SQL functions and `checkStatusAction`
(`src/features/card-check/api/check-status-action.ts`), not here.
`loopkit.admin_audit` is written by `admin-runner.ts` for staff actions and by
`admin-audit.ts` for `vendor-provision/route.ts`, which has no signed-in admin.
`tour-prefs.ts`'s `stampTourSeen` is the single write path into
`vendors.tour_seen_at`, shared by `src/app/api/tour-seen/route.ts` (the
client-fired, `keepalive` path) and `src/app/dashboard/layout.tsx` (the
durable server-render path that closes the race the client-fired path alone
can't). It upserts rather than updates, since `loopkit.vendors` starts with
no row for a vendor who hasn't yet visited `/profile`.
`merqo-vendor-profile.ts`/`merqo-vendor-status.ts`/`metrics.ts` form the HTTP
contract with the merqo parent app, reusing the same Supabase client
generically across schemas. `merqo-customer-notify.ts` is a different kind
of cross-kit call — a plain HTTP `fetch` (kit → merqo, not merqo → kit),
called by `redeemAction` (`src/app/dashboard/redeem-actions.ts`) for both its
customer notify (`notifyCustomerByPhone`) and vendor alert (`notifyVendor`)
calls — LoopKit no longer runs its own Telegram bot, both routes go through
merqo's shared one. `merqo-vendor-profile.ts`, `merqo-vendor-feedback.ts`,
and `merqo-support.ts` share their `.schema("merqo").rpc(...)` call plumbing
via `merqo-rpc.ts`'s `callMerqoRpc`; the three `/api/merqo/*` GET routes
(`metrics`, `vendor-status`) and the `vendor-provision`
write route share their Bearer-token check via `merqo-auth.ts`'s `bearerOk`.
`legal-gate.ts` is a third kind of merqo HTTP call (kit → merqo, like
`merqo-customer-notify.ts`, not the RPC-plumbing group above) — its
`requireCurrentLegalAcceptance` is called from `requireVendor`
(`src/features/auth/api/require-vendor.ts`), LoopKit's single gate entry
point, and its `checkLegalAcceptance` is reused directly by
`src/app/legal/accept/actions.ts` to prime the cache on a fresh accept.
`@merqo/ui`'s `safeRedirectPath` is used by that same `accept/`
page + action to validate the `next` redirect target.

## Shared package note

`safe-redirect.ts` and `image-resize.ts` moved to `@merqo/ui` (v0.31.0) — both were duplicated across all five repos. Import `safeRedirectPath` and `resizeToWebp` from `@merqo/ui` instead. `image-upload-adapter.ts` stays local: the Storage bucket and object path are LoopKit's own.

## Replaced-avatar cleanup

`image-upload-adapter.ts` also exports `removeReplacedAvatar(url)`, a best-effort delete of an avatar image that is no longer referenced. `ImageUploader` writes every upload under a fresh random name, so without it each avatar change left the previous image in storage forever. It checks every public avatar bucket (`booth-images`, `vendor-images`, `vendor-avatars`), because all five merqo apps share one signed-in user and so one `avatar_url`, which may have been set from any of them. It uses `@merqo/ui`'s `storagePathFromPublicUrl`, so an OAuth provider picture (a Google profile photo) is never treated as ours to delete, and it never throws. Each bucket's owner-folder DELETE policy still bounds what a vendor can remove.

## Reuse and ownership

`time.ts` owns hour/day constants so domain reporting and expiry helpers do not depend on UI class utilities; `utils.ts` re-exports the constants for compatibility.

`customer-proof-actions.ts` returns `ActionResult` from `@merqo/ui/kit-api`.

## Parent

[src](../README.md)

cards.ts reads complete keyset-paged results under the existing cookie client
and RLS. listCards orders by updated_at then id; activity counts page by id with
a fixed 30-day cutoff and deduplicated batches of at most 100 program IDs. Both
continue until an empty response, including when PostgREST caps pages below
the requested size, and reject later-page errors instead of returning partial
results. cards.pagination.test.ts exercises page ties, search preservation,
short pages, batches, errors and the unchanged exact-count helper. Concurrent
card updates are not a transactional snapshot across separate HTTP reads.

`security-headers.ts` holds the nonce route list and CSP source lists (its `needsNonce` delegates to `@merqo/ui/security`); the root layout takes its theme props from `@merqo/ui/next`; `ActionResult` and `isActionError` come from `@merqo/ui/kit-api`; `same-origin.ts` guards cookie-authenticated route handlers; `admin.ts` also requires `aal2` in `requireAdmin()`.

`security-headers.ts` also allows the Vercel toolbar origin (`vercel.live`) outside production.

`merqo-vendor-activity.ts`'s `computeVendorActivity(isPro, { programs, cards, events }, nowMs)` and `program-config.ts`'s `buildChanceConfig(variant, segments, { pityCeiling, rewardText, scratchCoverStyle })` take grouped arguments. Colour values for the mechanic art live in `tokens/`.

Empty activity cells use "-" and errors spell out "could not".

`merqo-entitlement-contract.ts` normalises the legacy "starter" tier to paid (LoopKit) or QKit so such a vendor is never treated as Free.
