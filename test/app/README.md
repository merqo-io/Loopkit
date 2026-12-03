# app

## Purpose

Vitest tests for `src/app/` Server Actions, layouts, and client components —
Supabase clients and `@/lib` collaborators mocked via `vi.mock`/`vi.hoisted`.

## Contents

- `change-type-action.test.ts` — validates entitlement and replacement input, then calls one atomic `replace_program` RPC; checks carry-over, expiry and failed or empty results without separate table writes
- `dashboard-actions.test.ts` — misc `src/app/dashboard/actions.ts` Server Actions covering program/card RPC calls, `adjustStampAction`'s delta/reason validation and the `adjust_stamp` RPC call shape (including its not-found-card error path), plus `redeemAction`'s vendor alert (calls `notifyVendor` with the vendor's own id and a redemption message on a successful redeem, routed through merqo's shared Telegram bot; a `notifyVendor` rejection never changes `redeemAction`'s own success result) and its sibling `notifyCustomerByPhone` call (called with the card's phone and a redemption message, and a rejection there also never changes `redeemAction`'s own success result); a separate "customer notify vendor toggle" block asserts the `vendor_notify_settings` gate — an explicit `customer_telegram_notify_enabled: false` row skips `notifyCustomerByPhone`, an explicit `true` row or (critically) no row at all still calls it, exercised via a table-aware `fromMock` that branches on the queried table name between the cards double-`.eq()` chain and the settings single-`.eq()` chain; `redeemPlantAction`'s reset-to-Seed assertion includes the view's `filled`/`total` counter fields
- `activate-schedule-actions.test.ts` — `activateProgramAction` (activates, revalidates the setup layout and dashboard, redirects to the card's dashboard; missing id and RPC failures return errors) and `scheduleRetirementAction` (schedules and redirects to `/setup`; missing fields, past dates, the Pro-only 42501 error and other failures return errors)
- `prep-program-action.test.ts` — `prepProgramAction`: creates an inactive replacement program and redirects to `/setup/<id>/edit`, sends `p_reward_expiry_days: null` for a type that doesn't support it, blocks a free vendor already at the live-in-play prep cap, blocks a free vendor prepping a non-stamp mechanic, maps a DB `insufficient_privilege` (42501) error to the upsell message, returns a generic error for other RPC failures, and rejects invalid input without calling the RPC
- `preview-state.test.ts` — `buildPreviewProgress`/`buildPreviewProgram`/`buildInitialCard`: `/setup` live-preview state builders; asserts the lucky view is the new `kind: "lucky"` shape, not the legacy dots counter; plant/cup view assertions include the `filled`/`total` counter fields and the cup variant's "Half Full" (not "Quarter Full") stage name; also covers `buildPreviewProgram`'s stamp branch threading `stampStyle`/`stampColor` into `config.stamp_style`/`stamp_color`, and `pointsRedemptionMode`/`pointsCatalog` into `config.redemption_mode`/`catalog`
- `profile-actions.test.ts` — vendor `/profile` action: `saveStallName` call after `requireVendor`
- Token resolution cases live in `dashboard-actions.test.ts` (importing from the split `stamp-actions`, `lookup-actions` and `redeem-actions` modules), including empty-input rejection without an RPC and card-to-voucher fallback
- `save-customer-notify-settings-action.test.ts` — `saveCustomerNotifySettingsAction`: upserts `vendor_notify_settings.customer_telegram_notify_enabled` true/false depending on the submitted checkbox state (an unchecked checkbox submits no field at all, resolving to `false`), returns a generic error without throwing when the upsert fails
- `save-qkit-earn-config-action.test.ts` — `saveQkitEarnConfigAction`: any vendor can save the setting (no plan check) and a missing program is rejected without a write.
- `save-program-action.test.ts` — `saveProgramAction`: create/update dispatch, free/Pro entitlement gate, RPC call shape; a free vendor is blocked (create or edit) from a non-stamp mechanic, a premium stamp style, or a custom stamp color, while a Pro vendor can save any of them
- `serve-customer.test.tsx` — jsdom: the vendor Counter serve flow (stamp/record-visit/lookup/redeem-plant end to end; the cup-variant plant lookup asserts via `Cup`'s `data-cup-coffee` hook, not an implementation detail of its old stroked-outline shape; its fixture uses the current "Half Full" cup stage name, not the old "Quarter Full"). Since the scan-first recompose it mocks `@/app/dashboard/counter/scan-hero` (exposing the same two scan buttons the old `scan-button` mock did) and passes `ServeCustomer`'s `shopName`/`shopJoinQrSvg`/`shopJoinLink` props via a shared `shop` fixture at every render site

## Parent

[test](../README.md)

serve-customer test asserts the plain "Reward unlocked!" heading (no emoji). Its lucky-mode win line reads "Won A prize!" (no emoji).

dashboard-actions test covers the resolveTokenAction read-failure and not-for-this-shop copy.

The plan-gate tests (`save-program`, `change-type`, `prep-program`, `activate-schedule`) assert the plan-limit errors say the feature is not available yet and never tell the vendor to upgrade. The save-program test expects the one-wording program-limit error "More programs are not available yet.".
serve-customer test also mocks `@/app/dashboard/counter/stamp-qr-actions`, since the counter now imports the Stamp QR dialog.
