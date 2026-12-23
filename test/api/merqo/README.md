# merqo

## Purpose

Vitest tests for the `src/app/api/merqo/` route handlers — the HTTP surface
merqo calls into LoopKit over.

## Contents

- `metrics.test.ts` — `GET /api/merqo/metrics`: bearer-secret auth (missing/wrong → 401) and the happy-path metrics payload
- `qkit-earn-config.test.ts` — `GET /api/merqo/qkit-earn-config`: bearer-secret auth, missing `vendor_id` → 400, config lookup by vendor
- `entitlement.test.ts`: `POST /api/merqo/entitlement`: 401 missing/wrong bearer, 400 bad JSON, bad payload and wrong kit, 404 `unknown_vendor`, 503 directory failure, 200 with the exact `upsert_vendor_entitlement` arguments, 200 for a stale push, 500 on upsert failure
- `vendor-provision.test.ts` — `POST /api/merqo/vendor-provision`: bearer auth (missing → 401), first-provision creates the vendor row and calls `provision_default_program`, re-provision (vendor row `23505` conflict) still calls `provision_default_program` unconditionally — which is a no-op returning a null id when the vendor already has a program, not an error — reports `plan: "pro"` when a `vendor_pro` row exists, 500 when `provision_default_program` errors (both on first provision and on a re-provision), 400 on a foreign-key violation (unknown `user_id`), and that a successful response (first provision or re-provision alike) records an `admin_audit` row attributing the action to the provisioned vendor's own id with `detail.actor: "merqo_system"` — while a failed provision records nothing
- `vendor-status.test.ts` — `GET /api/merqo/vendor-status`: 401/400 auth and validation, resolves a vendor found on `listUsers`' first page, paginates past a full first page to find one on page 2 (asserting the exact `{page, perPage}` args per call), stops once a partial page comes back, and 503s on a `listUsers` or table-read error
- `vendor-activity.test.ts` — `GET /api/merqo/vendor-activity`: 401 missing/wrong bearer, 400 missing `email`, 404 unknown vendor, 200 `active:false` for a vendor with no programs, 200 with real computed metrics for a vendor with programs, 503 on a `listUsers`/table-read failure
- `vendor-metrics.test.ts` — `GET /api/merqo/vendor-metrics`: the contract shape (local Zod copy), 400/401/404/503, zeros for no activity, Singapore-day window boundary, tenant scoping, and that a Free vendor gets all three metrics

## Parent

[api](../README.md)

Boundary regressions assert unauthorized and invalid requests cannot create a service client or query privileged tables. Later-page failures are surfaced, not silently converted to partial reports.

The `qkit-earn-config` route test is gone with the route; QKit now reads `loopkit.qkit_earn_offer` over RPC (migration `0062`).
