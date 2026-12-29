# Database tests

## Purpose

Run rollback-only pgTAP fixtures against a migrated local Supabase database with
`supabase test db`. These tests require Docker's Linux engine; prepared audit
fixtures have not yet been executed in this checkout.

## Contents

- `rls.test.sql` contains 96 assertions for vendor isolation, upgrade requests,
  retired local feedback writes, notification settings, referral operations,
  provisioning, birthday bonuses, manual adjustments, legal-cache isolation and
  storage limits. Owner-level legacy reward fixtures do not prove anonymous
  authorization of the current customer endpoints.
- `qkit-reward-code.test.sql` covers `customer_use_voucher_at_qkit` (stubs `qkit.issue_reward_code`): happy path, idempotent retry, wrong customer or vendor, missing vendor config, anon denied, and free-item issuance (booth and item passed through, constraint rejects missing booth, item or a value).
- `customer-capability.test.sql` and `earn-customer-capability.test.sql` exercise
  customer and earn proofs; `retired-rpc-permissions.test.sql` checks retired RPC
  grants.
- `scan-stamp-claim.test.sql` covers the per-visit stamp QR: service-only grants, enrolling and stamping from a scan, the `scan` ledger source, duplicate code, cooldown (default and shorter), inactive program, bad input, owner-only reads of `scan_claims`, and the owner-checked cooldown setter.
- `qkit-earn-offer.test.sql` checks that only the service role can call `qkit_earn_offer`, that it answers enabled, disabled and unknown vendors with the reward, goal and stamps-per-order keys, that a vendor with no config row, Pro or free, defaults to its oldest active stamp program and can claim, that an explicit off stays off, that a claim with no config row works once per order, and that it exposes no customer data.
- `reward-rpc.test.sql`, `plant-redemption.test.sql` and
  `plant-redemption-parity.test.sql` exercise reward state and redemption contracts.
- `anon-abuse-limits.test.sql` covers the `0064` limiter (grants, RLS, window counting) and the 5-per-day referral credit cap, including retry of a reserved guest, the cap resetting, a past window not carrying its count and out-of-range parameters being rejected.
- `visit-compare-and-swap.test.sql` and `referral-cas.test.sql` cover state snapshot
  conflicts; `atomic-program-replacement.test.sql` covers replacement contracts.
- `points-and-voucher-locks.test.sql` and `stamp-redemption.test.sql` cover lock
  ordering and voucher status; `isolation/stamp-redemption.spec` is a separate
  PostgreSQL multi-session isolation fixture, not automatically run by pgTAP.
- `marketing-consent.test.sql` covers consent grants, proof checks, vendor isolation, vendor-only withdrawal, immediate effect and the append-only trigger.
- `card-removal.test.sql` covers the `0077` cascade: the service role removes a card that earned from a QKit order, taking its stamp and earn events and leaving another card's.
- `vendor-entitlements.test.sql` covers the `0066`/`0067` cache: grants, own-row reads, the `issued_at` ordering (older and equal pushes are no-ops) and `is_pro` for paid, free and lapsed rows.
- `db-hygiene.test.sql` covers the `0063` foreign key indexes, RLS on every table, own-row `vendor_entitlements` reads and no client access to `qkit_earn_events`.
- `retention-purges.test.sql` covers the `0065` purges (old rows deleted, recent and active customers kept, cascade through cards, vouchers, consents, earn events and referral rows), the token-gated `customer_erase` (wrong, other-vendor, missing token rejected; one vendor only), grants and, through dynamic SQL, cron job registration.
- `audit-truncate-privilege.test.sql` checks effective maintenance privileges and
  denied audit truncation; `legacy-feedback-privileges.test.sql` checks retired
  client writes and retained service maintenance access.

Mocked application tests and SQL source-string assertions cannot establish live
RLS or concurrent transaction behavior. Report database execution separately.

## Parent

[supabase](../README.md)

`rls.test.sql` asserts the provisioned default program is named "Stamp card".
