# workflows

## Purpose

GitHub Actions pipelines: CI (build/test/coverage/hygiene gates) and
security scanning.

## Contents

- `ci.yml`: main CI pipeline. Every job is skipped for the `staging-sync` push to `staging`, which repeats a commit also tested on `main`. `check + unit` runs harness integrity (`.claude/verify-harness.sh`), the `.claude/ci-gates.sh` gates (dependency audit, test budget, supply chain, licences, secrets, changelog, comments, dead code and the rest), `pnpm check`, `pnpm test:ci` and the 80% changed-line coverage gate; the PR-only gates compare with the base branch and honour the `skip-changelog`, `skip-comment-check` and `allow-gate-change` labels, and change size is skipped on a same-repo `staging` -> `main` promotion. `build (next build)` builds with dummy Supabase env vars and a fixed CI-only server actions key, checks the bundle budget and smoke-tests the built app. Also a Playwright e2e smoke job, a `db` job (migrations + pgTAP RLS), a README-freshness gate (ignores `changelog.d/` fragments; `skip-readme-check` label bypasses) and a PR-only, advisory `mutation` job that Stryker-mutates the `src/lib/*.ts` files the PR touched; its changed-file diff uses `--diff-filter=d` so a PR that only deletes a `src/lib` file does not crash the job, type-only `src/lib/db-types/` files are filtered out, and a PR with nothing left to mutate exits 0.
- `ci.yml` declares workflow-level `permissions: contents: read`; no job writes via `GITHUB_TOKEN`, so add a per-job `permissions:` block only when a step needs more.
- Every job sets `timeout-minutes` (about 2x its slowest recent successful run, minimum 10; the advisory `mutation` job is capped at 60) so a hung runner can't burn minutes. `ci.yml` and `security.yml` use workflow-level `concurrency` keyed on the PR number (or ref), cancelling superseded runs on pull requests only, never on pushes.
- `security.yml` — secret scan (gitleaks, full history) + the fail-closed `.claude/ci-gates.sh deps` dependency audit (`pnpm audit`, any severity, production and dev dependencies); no CodeQL job, since code scanning requires GitHub Advanced Security which isn't available on this private repo's plan The gitleaks job installs the pinned release binary and checks its SHA-256, because gitleaks-action needs a paid license on organization-owned repos. It scans the PR commits, or the pushed range on `main`.

- `staging-sync.yml`: on push to `main` (or a manual run), fast-forwards the
  `staging` branch to `main`, so after a `staging` -> `main` promotion (merge
  commit) the two stay identical. Vercel deploys `staging` itself on every push.
  Fast-forward only: a diverged `staging` fails the job instead of being
  overwritten. The push uses the
  merqo-staging-sync GitHub App token, because a ruleset limits `staging`
  pushes to that app; the job's own `GITHUB_TOKEN` is read only.

## Connectivity

Both files are independent top-level workflows triggered on the same
events (`push` to `main`, every `pull_request`); neither calls the other.
`ci.yml`'s harness-integrity step and gates duplicate checks also run by
`lefthook.yml` so a bypassed or missing local hook still
gets caught before merge.

## Parent

[.github](../README.md)

The unit suite runs once with coverage. Vitest enforces at least 80% statements, branches, functions and lines over production source; any existing changed-line coverage gate remains in place.

The disposable database job stages the actual merqo migration chain from immutable revision a6f53cf4221a9e3f99feca0e3d675e755f6908bb before LoopKit's chain. This provides the shared event schema required by earn authorization. Only runner-local migration filenames are sequenced; migration contents and authorization policies are unchanged. Update the pinned dependency deliberately when merqo schema contracts change. No linked or production database is used.

The PR-only gates in `ci.yml` fail when `origin/<base>` is missing, and read the base branch from `env`.
