# .claude

## Purpose

Claude Code harness for loopkit: hook scripts that enforce guardrails at
tool-call/session boundaries, project skills, the harness integrity manifest
and its verifier, and the merge-base snapshot the manifest is checked
against.

## Contents

- `ci-gates.sh` + `gates.txt`: the merge gates CI runs, and the list of which gates must run where
- `dep-audit-allow.txt`: expiring advisory allowlist for `ci-gates.sh deps`
- `gate-baseline.txt`: findings that predate the gates; only new ones fail
- `allowed-licences.txt`, `licence-exceptions.txt`, `registry-hosts.txt`, `release-age-exclude.txt`, `change-size-exclude.txt`, `bundle-budget.txt`, `test-count.txt`: the gates' allow-lists and budgets
- `review-checklist.txt`, `review-checklist-stack.txt`, `agents/`: the pre-merge review
- `deps-gate.sh`: unused; kept with `.husky/` because `harness.json` lists both and the harness checks fail without them
- `harness-reviewed.txt`, `seeded-paths.txt`: which seeded files are kept local, and what the refresh seeded
- `comment-hygiene-patterns.txt`: the change-narration pattern list read by `hooks/post-edit-comment-check.sh` and `scripts/check-comments.sh`
- `harness.json`: harness manifest with the Protostar version, stack and route, plus `seeded_files`, the enforcement-layer file list (path and sha256 `origin_hash`) that `verify-harness.sh` compares against committed HEAD blobs
- `hooks/`: the lifecycle scripts `settings.json` wires up (`hooks/README.md`)
- `regen-harness.sh`: human-run only; rewrites the `origin_hash` values in `harness.json` to bless an intentional harness edit
- `settings.json`: wires each script in `hooks/` to a Claude Code lifecycle event (PreToolUse, PostToolUse, Stop, SessionStart, UserPromptSubmit) and sets tool `permissions` (allow, deny, ask) and skill overrides
- `skills/`: project skills (`next-verify`, `skill-audit`, `supabase-migrate`, `test-consolidate`)
- `verify-harness.sh`: harness integrity and gate-wiring check; read-only; run by CI and the `pre-push` hook
- `.harness-base/`: snapshot of the seeded templates, used to merge harness updates; not a runtime guard

## Connectivity

`settings.json` is the wiring diagram: it maps each Claude Code lifecycle
event to a script in `hooks/` (e.g. `PreToolUse` → `protect-files.sh` and
`block-no-verify.sh`, `Stop` → `stop-checks.sh`), so a hook script does
nothing until `settings.json` references it. `harness.json`'s `seeded_files`
list is the source of truth for which of those hook scripts (plus
`settings.json` itself, the git-hook, gitleaks and CI config) count as
"enforcement layer". `verify-harness.sh` hashes each listed committed HEAD blob
and fails if it drifts from the recorded `origin_hash`; uncommitted guard edits
are not verified by this check. `skills/` holds project skills invoked
on-demand; `skill-usage-log.sh` (in `hooks/`, wired via the `PostToolUse`
`Skill` matcher) appends a line to `.claude/skill-usage.log` on every
skill invocation, which the `skill-audit` skill (`skills/skill-audit/`)
later aggregates to surface repeated workflows worth capturing as a new
project skill.

## Parent

[loopkit](../README.md)
