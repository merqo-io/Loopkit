# c

## Purpose

Customer-facing, unauthenticated QR-entry route — the actual card-check UI
lives in `@/features/card-check`.

## Contents

- `page.tsx` — `CheckPage`: thin route entry that resolves the vendor's
  active programs from the `v` search param via the `vendor_active_programs`
  RPC (public, `SECURITY DEFINER`; an unknown vendor id just returns an
  empty list), then renders `CheckForm` from `@/features/card-check` inside `CustomerShell` (h1 is the shop name), passing
  through an optional `ref` search param (a host/couple referral link —
  `src/app/dashboard/referrals/`) as `CheckForm`'s `referralCode` prop. When the vendor has active programs it also resolves the shop name (`getShopName`) and passes it to `CheckForm` as `shopName`, which the consent checkbox renders and posts back
- It reads (never writes) cookies through `readDeviceProof` and passes `hasSavedCard` to `CheckForm`, which then opens the saved card with a server action (not when `ref` is present); joining and refreshing the cookie never happen in the GET render.
- Without a `v` param `page.tsx` renders `MyCards` instead of the form.
- `my-cards.tsx` — `MyCards`: one row per shop with a card saved on this browser, linking to `/c?v=<vendor>`. With none, or when the lookup fails, an `EmptyState` says to scan the shop QR again or open the shop's card link, with a link home.
- `saved-cards.ts` — `loadSavedCards`: takes `listDeviceProofs` (marker-checked cookies only) and keeps each token whose program belongs to the cookie's vendor. That card's phone then finds the shop's cards in active programs, matched per phone and vendor pair. The label is the program name and progress (or `Expired`) for one card, `N cards` for several, `No active card right now` for none, and `Open to see your card` when progress cannot be read. Read only (no join RPC, no cookie writes), and no phone or token leaves it.
- `page.dom.test.tsx`, `my-cards.dom.test.tsx` — tests for the two views.

## Parent

[app](../README.md)
