# earn

Customer-facing stamp claims reached through a completed QKit order link.

- `actions.ts` validates the order UUID, phone, name and optional saved token. It resolves the order's vendor through a service-only RPC, then invokes `customer_qkit_earn_claim`. Existing cards and retries require a current card token scoped to that vendor and phone. A first enrollment returns only a freshly inserted credential; database conflicts require recovery. The action saves proof in the HttpOnly vendor cookie and returns only progress to the form.
- `actions.ts` runs the phone through `allowAnonymousAction` (per IP and per phone, fail closed) before any RPC.
- `actions.ts` also records a marketing opt-in (`customer_set_marketing_consent`, source `earn`) when the unticked box was ticked, using the returned card proof and the wording rebuilt from the shop name the form showed (`shownConsentWording`). A stale or unconfirmable shop name stores nothing. A failed save keeps the stamp and sets `marketingSaveFailed`.
- One-tap claim (`mode=saved`, order and scan): the request carries only the order id or stamp code. The action resolves the vendor, reads the device-proven saved card (`@/lib/saved-card`), limits in the `earn` bucket on the token before the phone lookup and on the phone before claiming, and calls the same RPC with no name and no marketing opt-in. A missing card or `customer proof required` returns `fallback`, which opens the typed form. `order already claimed` has its own message only here, where the phone is proven; typed claims keep one recovery message so they never reveal whether a number is registered. `saved-actions.test.ts` covers it.
- "Use another number" (`mode=other`): without a typed card code, the saved card token is sent only when the typed phone matches the saved card, so another person on the same browser can enrol.
- `actions.test.ts` covers enrollment, saved and manual proof, denied recovery, malformed responses, transport failures, cookie failures and the marketing opt-in.
- `earn-form.tsx` renders phone, optional name and optional saved card token inputs. Lost cards use vendor-assisted recovery. A `DataCollectionNotice` from `@merqo/ui` states why phone and name are collected and links to `/legal/privacy` (PDPA Notification Obligation; display only, no consent record). An unticked `MarketingOptIn` checkbox carries the exact consent wording. Successful claims show stamp progress, reward copy and a "See your card" link to `/c?v=<vendor>`. With a `savedPhone` it first shows the masked number, "Claim stamp" and "Use another number"; switching or falling back focuses the phone field.
- `earn-form.dom.test.tsx` covers rendering, submission, progress and visible errors.
- `page.tsx` reads the order search parameter and renders the form or incomplete-link copy inside `CustomerShell`. It resolves the shop name (order to vendor via `qkit_earn_vendor`, then `getShopName`) for the greeting and passes it to the form as `shopName` for the consent wording. It also passes `savedPhone`, the masked phone of a device-proven saved card; the full phone and token never reach the client, and the render writes nothing.

- `claimScanAction` (in `actions.ts`) claims one stamp from a counter QR (`/earn?t=<token>`). It verifies the HMAC token (`@/lib/stamp-token`: tampered or expired codes fail before any RPC), applies the same phone limiter, resolves the vendor with `scan_stamp_vendor` (inactive programs refuse), then calls `customer_scan_stamp_claim` with the same card-proof rules as order claims. The database enforces the per-card cooldown and one claim per code; its errors map to friendly messages. `scan-actions.test.ts` covers it, including a missing signing secret. `page.test.tsx` checks the invalid-code state when the secret is missing. `page.tsx` renders the same `EarnForm` with a `stampToken` for `?t=`.

Migration `0056` closes direct access to the legacy phone-only lookup and commit functions. The guarded SQL wrapper preserves persisted stamp limits and idempotency. Database authorization and conflict regressions are in `supabase/tests/earn-customer-capability.test.sql`; these require a disposable local database.

[app](../README.md)

The service-client import carries an eslint-disable reason: the order link is the credential.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`; only `badge`, `alert-dialog`, `avatar`, `dropdown-menu`, `popover`, `table`, `toggle` and `toggle-group` remain in `src/components/ui/`.

- `earn-form.tsx` submits with the shared `AsyncSubmitButton`.
