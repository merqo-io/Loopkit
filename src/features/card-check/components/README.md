# Card-check components

- check-form.tsx submits vendor, phone, optional saved card code and referral code. It renders generic recovery guidance without revealing whether a phone has a card. A successful check stores the opaque capability in an HttpOnly cookie and renders authorized cards.
- check-form.tsx, when `hasSavedCard` is true at mount, and there is no referral code, calls `openSavedCardAction` once and shows `ListSkeleton` with an "Enter number instead" button meanwhile. Forgetting from the auto-opened header moves focus to the phone input. The auto-opened view masks the phone and offers both "Not you? Change number" and "Forget saved card on this browser".
- use-saved-card.ts holds that one-time open and merges its result with the form state.
- recent-visits.tsx lists `StatusState.history` under a "Recent visits" heading, after the cards so it does not push the reward QR down, with Singapore times via `formatDateTime`. It renders nothing without visits. A points reward chosen on the page shows after the card is reopened.
- program-card-status.tsx renders progress, card and voucher QR codes, each expiring voucher's "Use by" date (Singapore time, via `formatDate`), and a saveable card code. Fresh-cycle reset is available only for an expired card; lost credentials require the shop. Retired-card notices are optional local preferences, written without em dashes (guarded by `src/components/landing/guardrails.test.tsx`). Card and voucher QR wells use the `bg-paper` token, light in both themes so the code stays scannable.
- points-catalog-picker.tsx submits vendor and program scope; the server reads the capability cookie and the database checks ownership and balance. Pending state always clears after failures.
- birthday-field.tsx submits an optional birthday through the proof-checked `setCustomerBirthdayAction` in `../api/card-actions`.
- marketing-consent-toggle.tsx is the card-view control for offers by message. It shows the consent wording, a confirmed "Stop marketing messages" button and a "Turn on offers" button, both through setMarketingConsentAction (`../api/consent-actions`), and flags a failed save from the join.
- erase-data.tsx is the two-step "Delete my data at this shop" control. It calls eraseMyDataAction (`../api/consent-actions`) after an explicit confirm and, on success, check-form returns to the join form.
- check-form.tsx asks for confirmation (`ConfirmDialog`: Keep card / Forget card) before forgetting the saved card on this browser, and its summary link reads "Not you? Change number".
- check-form.tsx also renders the shared unticked MarketingOptIn checkbox on the join form and the toggle once cards are found.

Component tests verify rendering, form payloads, retry states and the expired-cycle reset boundary. Capability cookie and direct SQL authorization regressions live in src/lib/customer-proof.test.ts and supabase/tests/customer-capability.test.sql.

[Parent](../README.md)

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`, including the alert dialog, popover, toggle and toggle group; no local primitives remain.

## Reuse and ownership

`program-card-status.tsx` delegates pure progress rendering to `components/progress-visual.tsx`. It retains customer plant seeding, catalog redemption, voucher state and recovery/regeneration actions.

Every `dangerouslySetInnerHTML` here is `qrSvg()` output over a server-minted token.

Customer-facing copy has no emoji or contractions.

`birthday-field.tsx` uses the shared Select for month and day (44px triggers) and `check-form.tsx` renders "Change number" with the shared `Button`.

`use-at-qkit-button.tsx` is the "Use at QKit checkout" control on each voucher: it confirms, calls `spendVoucherAtQkitAction`, then shows the `LK-` code with a copy button; a voucher already spent for a code shows "Show code" instead, which re-calls the action and gets the same code; `use-at-qkit-button.dom.test.tsx` covers it.

`program-card-status.tsx` (retired-card notice) uses the shared `readStored`/`writeStored`/`useMediaQuery` helpers from `@merqo/ui` instead of local storage and media-query code, as do the visits trend, remember-program and serve-cta modules elsewhere in this slice.

The code's copy action in `use-at-qkit-button.tsx` is `@merqo/ui`'s `CopyButton`, with LoopKit's toasts passed as `onCopied` and `onError`.
