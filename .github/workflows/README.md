# workflows

## Purpose

GitHub Actions pipelines: CI (build/test/coverage/hygiene gates) and
security scanning.

## Contents

- `ci.yml` — main CI pipeline, four jobs plus three PR-only gates: harness integrity (`.claude/verify-harness.sh`), `pnpm check`/`pnpm exec vitest --run --coverage`/coverage with an 80% changed-line gate (`diff-cover`); a separate `next build` job with dummy Supabase env vars; a Playwright e2e smoke job; a CHANGELOG-required-for-`src/`-changes gate (`skip-changelog` label bypasses); a README-freshness gate requiring every changed folder's `README.md` also be in the diff (`skip-readme-check` label bypasses) — the CI-time counterpart to `.husky/lib/readme-coupling.sh`'s commit-time nudge; a comment-hygiene gate scanning only the PR's added lines (`git diff -U0`) for change-narration comments, using the first 10 (hard-precision) lines of `.claude/comment-hygiene-patterns.txt` (`skip-comment-check` label bypasses) — the CI-time hard gate counterpart to `.husky/lib/comment-hygiene.sh`'s commit-time warn-only nudge and `.claude/hooks/post-edit-comment-check.sh`'s live edit-time nudge, both of which scan the full 13-line pattern file. Also a `db` job (migrations + pgTAP RLS) and a PR-only, advisory `mutation` job that Stryker-mutates whichever `src/lib/*.ts` files the PR touched — its changed-file diff uses `--diff-filter=d` so a PR that only _deletes_ a `src/lib` file (nothing left to mutate) doesn't crash the job trying to mutate a file that no longer exists; type-only `src/lib/db-types/` files are filtered out too, since Stryker finds no tests for them, and a PR with nothing left to mutate exits 0.
- `ci.yml` declares workflow-level `permissions: contents: read`; no job writes via `GITHUB_TOKEN`, so add a per-job `permissions:` block only when a step needs more.
- Every job sets `timeout-minutes` (about 2x its slowest recent successful run, minimum 10; the advisory `mutation` job is capped at 60) so a hung runner can't burn minutes. `ci.yml` and `security.yml` use workflow-level `concurrency` keyed on the PR number (or ref), cancelling superseded runs on pull requests only, never on pushes.
- `security.yml` — secret scan (gitleaks, full history) + the fail-closed `.claude/deps-gate.sh` dependency audit (`pnpm audit --prod`, high/critical severity); no CodeQL job, since code scanning requires GitHub Advanced Security which isn't available on this private repo's plan The gitleaks job installs the pinned release binary and checks its SHA-256, because gitleaks-action needs a paid license on organization-owned repos. It scans the PR commits, or the pushed range on `main`.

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
`ci.yml`'s harness-integrity step and README-freshness gate both duplicate
checks also runnable locally (`.claude/verify-harness.sh`,
`.husky/lib/readme-coupling.sh`) so a bypassed or missing local hook still
gets caught before merge.

## Parent

[.github](../README.md)

The unit suite runs once with coverage. Vitest enforces at least 80% statements, branches, functions and lines over production source; any existing changed-line coverage gate remains in place.

The disposable database job stages the actual merqo migration chain from immutable revision a6f53cf4221a9e3f99feca0e3d675e755f6908bb before LoopKit's chain. This provides the shared event schema required by earn authorization. Only runner-local migration filenames are sequenced; migration contents and authorization policies are unchanged. Update the pinned dependency deliberately when merqo schema contracts change. No linked or production database is used.

The three PR-only gates in `ci.yml` (changelog, README freshness, comment hygiene) fail when `origin/<base>` is missing, and read the base branch from `env`.
