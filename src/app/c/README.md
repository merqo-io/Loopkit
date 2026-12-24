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
- Without a `v` param the page shows a next-step message (scan the shop QR again or open the shop's card link) and a link home instead of the form.

## Parent

[app](../README.md)
