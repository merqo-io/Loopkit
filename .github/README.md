# .github

## Purpose

GitHub-native config: dependency-update policy and the Actions CI/security
pipelines.

## Contents

- `dependabot.yml` — weekly npm + github-actions dependency scan; version-update PRs are disabled (`open-pull-requests-limit: 0`, intentional reduction of version-update noise); a 7-day cooldown applies, and PRs for known CVEs still open
- `workflows/`: the CI, security and staging-sync pipelines

## Connectivity

`dependabot.yml` configures GitHub's built-in dependency bot directly — no
workflow file needed for it to run. `workflows/` holds the two Actions
pipelines (`ci.yml`, `security.yml`) that trigger on `push`/`pull_request`
against `main`; `ci.yml` invokes `.claude/verify-harness.sh` after dependency installation in the unit
job, so a harness-integrity failure fails CI the same way a test failure
would.

## Parent

[LoopKit](../README.md)
