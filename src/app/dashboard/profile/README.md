# profile

## Purpose

Vendor profile page at `/dashboard/profile` — lets a vendor edit their stall name, social/website links, profile icon, private display name, and sign-in password, each saved independently.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`.

## Contents

- `telegram-actions.ts`: server actions `connectTelegram()` (rate limited per vendor, returns merqo's deep link and its QR), `sendTestAlert()` (five an hour per vendor, sends a fixed test message through merqo and reports `sent`, `not_linked` or `failed`) and `disconnectTelegram()` (deletes the vendor's shared Telegram row). All take the vendor id only from `requireVendor()`. Test: `telegram-actions.test.ts`.
- `telegram-alerts.tsx`: `TelegramAlerts`, the async server component that reads the link status; `page.tsx` streams it under `Suspense` so a slow merqo never holds up the page.
- `telegram-card.tsx`: `TelegramCard`, the client wrapper around `@merqo/ui`'s `VendorTelegramSection` (connect, disconnect, check connection, and while connected a "Send test" button with its result line). It covers the vendor's own stamp card reward alerts, not the customer confirmation setting in `#integrations`. Test: `telegram-card.dom.test.tsx`.
- `page.tsx` keeps `PageHeader`'s default bottom margin. The parent's `space-y-*` gap is
  a zero-specificity `margin-bottom`, so `mb-0` on the header would cancel it
  and the heading would touch the content below.
- `actions.test.ts` — unit tests for `updateSocialLinksAction`: saves valid links while preserving the existing `stall_name`, rejects an invalid URL without calling `patchVendorProfile`, errors when not signed in, and errors (without revalidating) when the field-specific patch fails.
- `actions.ts` — server actions `updateStallNameAction()` (thin wrapper around `saveStallName`, `src/lib/vendor.ts`, revalidates the dashboard layout), `updatePasswordAction()` (Zod-validates an 8-72 char password, updates it via the Supabase auth client), and `updateSocialLinksAction()` (Zod-validates each link as an optional URL, uses a field-specific shared-profile patch for `social_links`, preserving concurrent stall-name changes).
- `page.tsx` — `ProfilePage` server component (also hosts the former Settings page: an `#integrations` block with `QkitEarnSettings` and `CustomerNotifySettings`, loaded from `qkit_earn_config` / `vendor_notify_settings`, plus a free "QKit reward code" section (`QkitRewardCodeSettings`, reads `qkit_code_kind`/`qkit_code_value`/`qkit_code_booth_id`/`qkit_code_item_id`; the "Free item" type picks one of the vendor's qkit booths from `listVendorQkitBooths` and a priced item of it); with no `qkit_earn_config` row the oldest active stamp program is passed as already on, mirroring `qkit_earn_resolve_program`); requires a vendor, loads the vendor profile (`getVendorProfile()`, `src/lib/vendor.ts`) and auth `user_metadata` display name, reads the shared `merqo.vendor_profile` row's `social_links` (degrading to `{}` on failure, same pattern as `/setup`'s page), and renders `@merqo/ui`'s `BackButton` ("Back to dashboard") above `ProfileForm`. Its root element is `<PageContainer width="form" className="space-y-8">` — deliberately narrower than the `../layout.tsx` `<main>`'s shared `max-w-7xl` (this form genuinely reads better constrained), so it uses the shared `form` width of `PageContainer` inside that container rather than stretching full-width.
- `profile-form.dom.test.tsx` — jsdom tests for `ProfileForm`: renders all 5 sections, prefills the social-links fields from `socialLinks` and saves them via `updateSocialLinksAction`, saves the stall name via `updateStallNameAction`.
- `profile-form.tsx` — `ProfileForm` client component; `@merqo/ui`'s `TwoColumnSections` (column 1: stall name, profile icon, change password; column 2: display name, social links — the locked cross-kit order) of five independently-saving `Section` cards (stall name via server action, social/website links via `@merqo/ui`'s `SocialLinksFields` + server action, avatar via `@merqo/ui`'s `ImageUploader` + browser auth client, display name via browser auth client, password change with client-side confirm match).

## Server-component note

The back nav here renders `@merqo/ui`'s `BackButton` with no
`LinkComponent` override. This page is a Server Component, and passing
`next/link` in as a prop sends a function across the Server → Client
boundary (the interactive `BackButton` is a Client Component), which Next rejects
at render. `BackButton` falls back to a plain `<a>`.

## Shared package note

The avatar upload's resize step now calls `@merqo/ui`'s `resizeToWebp` (v0.31.0). v0.31.1 also fixes a latent bug there: a filename with no dot used to yield the whole name as its extension.

## Replaced-avatar cleanup

The avatar save handler deletes the image it orphans: after a successful save, the previous avatar (including on Remove); after a failed save, the fresh upload, which is then referenced nowhere. On a failed save it also restores the previous avatar in state rather than keep showing an image that was never saved.

- `loading.tsx` — `ProfileLoading`, a static skeleton (`role="status"`, `aria-busy`, sr-only label) mirroring the page layout while the route streams in.

`useAsyncAction` comes from `@merqo/ui`; call sites pass `(fn: () => Promise<void>) => fn()` as the action.

## Parent

[dashboard](../README.md)

Shared name and social-link writes use field-specific patch_vendor_profile updates, preserving the other column under concurrent saves. Missing rows are provisioned atomically; empty social links explicitly clear links.

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.

profile-form.errors test pins the "Could not save" and "do not match" copy.

This folder now imports its shared page and dialog components from `@merqo/ui` (v0.42.1) instead of local copies.

- `loading.tsx` uses `ListSkeleton` from `@merqo/ui`.

The QKit stamp setting is free for every vendor and defaults to the oldest active stamp program; the page no longer reads the plan.
