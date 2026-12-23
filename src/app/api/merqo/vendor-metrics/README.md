# vendor-metrics

## Purpose

`GET /api/merqo/vendor-metrics?email=` — the vendor's own loyalty numbers for
merqo's vendor dashboard tile. Same bearer secret as `vendor-status`
(`MERQO_METRICS_SECRET`).

## Contents

- `route.ts` — `GET`: 401 bad bearer, 400 bad `email`, 404 unknown user, 503
  failed read, otherwise `{ product, generated_at, metrics }` with three
  metrics in order: visits in the last 7 days (headline), rewards in the last 7
  days, cards issued. A vendor with no activity gets zeros.

Definitions follow the Stats page (`classifyActivity` in
`src/lib/stats-metrics.ts`): stamps and visits are visits, redeems and winning
visits are rewards, and cards are counted, so one person on two programs counts
twice. Only the headline has a `hint`, the one merqo renders. "Last 7 days" is today and
the six Singapore days before it. The Stats page shows these figures on every
plan, so Free and Pro vendors get the same three.

Each figure is a head-only count scoped through `cards` to `programs.vendor_id`,
so the response stays inside the hub's 2000 ms timeout. No customer names or
phone numbers are read.

## Parent

[merqo](../README.md)
