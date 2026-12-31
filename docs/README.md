# docs

## Purpose

Non-code documentation: the project's non-negotiable architecture
invariants, the Supabase/Vercel/merqo deploy runbook, and the full
spec/plan development history.

## Contents

- `CONSTITUTION.md` — non-negotiable architecture invariants for LoopKit (Supabase/RLS divergence from stock Protostar, schema ownership, etc.) the rule that DB types in `src/lib/db-types/` are updated by hand after each migration, plus the enumerated list of protected governance files (agent instruction files, harness config/hooks, `.husky/*`, `.lefthook/*`, `lefthook.yml` and `.gitleaks.toml` git-hook enforcement, CI pipeline definitions); overrides `AGENTS.md`/skills on conflict, changes require an explicit Human Approval Override in the PR
- `DEPLOY.md`: deploy & attach runbook: apply migrations to the shared Supabase project (A), deploy to Vercel (B; only `main` auto-deploys, PR previews are on demand via the `vercel` CLI), attach to merqo (C), plus a Staging section: LoopKit's `Preview` values on the shared staging Supabase project and the staging-first gate for PRs that add a migration; its apply-in-order migration list is kept in sync with `supabase/migrations/` (currently through `0070`, whose `0066` to `0070` replace the `vendor_pro` grant step with the cache of merqo's pushed entitlement; disposable database CI passes, while production rollout and multi-session isolation remain pending) `STAMP_QR_SECRET` (signs the counter stamp QR and the saved-card device marker on `/c`, 32+ characters) is listed under the env vars. Repo links point at the `merqo-io` GitHub organization.
- `FILE-LAYOUT.md` — source map (directory-by-directory, including the split dashboard actions, `src/lib/db-types/` and `stats-*` modules) moved out of `AGENTS.md`; lists the `/setup` programs list and its `new` and `[programId]/{edit,migrate,prep,schedule}` sub-routes
- `DATA-MODEL.md` — Telegram/notify, referral and `admin_audit` retention notes moved out of `AGENTS.md`. The shared vendor Telegram connection is made from the Telegram alerts card on LoopKit's or merqo's profile page
- `harness.md`: the merge gates, where each runs and how to fix a failure
- `adr/`: architecture decision records
- `meta/`: review and backlog evidence, and the AI harness reference
- `superpowers/`

## Parent

[LoopKit](../README.md)

Deploy notes refer to the default program new vendors receive as "Stamp card".

Governance files (`AGENTS.md`, `DESIGN.md`, `docs/CONSTITUTION.md`) follow the same casing convention.
