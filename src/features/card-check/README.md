# card-check

## Purpose

The customer flow at /c?v=<vendorId> creates new cards or reads existing cards with a saved possession capability. The browser stores the capability in an HttpOnly vendor-scoped cookie; customers can also save the displayed card code for another device. Phone numbers alone cannot recover existing cards.

On the device where a card was saved, /c opens it without asking for the phone again: the page shows a skeleton while `openSavedCardAction` runs, then the cards with the phone masked. This needs a second HttpOnly cookie, the device marker (see `src/lib/customer-proof.ts`), because the card QR and code are the capability itself and a photograph of them must not open the card or reveal the phone. Opening runs `customer_join`, so it can enroll the customer in programs the shop has added since. Any failure falls back to the normal form. A referral link (`?ref=`) never opens on its own, because the code can credit the host for an existing customer too. While it opens, "Enter number instead" reveals the form and a late result is ignored. Earned rewards show their "Use by" date.

Lost capability recovery requires the owning shop, which rotates credentials while preserving progress. Customers with valid proof can start a fresh expired cycle, choose points rewards, enter an optional birthday and turn offers by message on or off. Marketing consent is never required to join: the join form's opt-in checkbox starts unticked. Referral links preserve the same proof requirement for existing customers. New phone enrollment remains unverified; referral identity abuse is a separate product policy concern.

## Contents

- `api/`
- `components/`
- `index.ts` — barrel re-exporting `CheckForm`
- `types.ts` — shared `CardStatus`/`StatusState` types and the
  `STATUS_IDLE` constant. `CardStatus.activeVouchers` (every program type; empty when none) lists each currently
  active voucher's own id/reward text/expiry/pre-rendered QR.
  Each voucher also carries `codeIssued`, true once it was spent for a QKit code (shown as "QKit code issued" with a "Show code" button).
  `MarketingStatus` (`StatusState.marketing`) carries the current consent
  state, the shop name its wording is rendered from and whether a save failed.
  `CardVisit` (`StatusState.history`) is one "Recent visits" line: id, customer wording, program name (only with several cards) and time

## Connectivity

`index.ts` is the only path external code should import from —
`src/app/c/page.tsx` imports `CheckForm` through it. `api/` and
`components/` are private implementation, consumed internally by
`index.ts` and by each other (`components/check-form.tsx` imports
`checkStatusAction` from `../api/check-status-action`, `components/program-card-status.tsx`
imports `regenerateCardAction` from `../api/card-actions`).

## Parent

[features](../README.md)
