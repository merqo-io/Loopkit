# hooks

## Purpose

The scripts `.claude/settings.json` wires to Claude Code lifecycle events —
the actual guardrail logic (secret/CI protection, commit hygiene, type
feedback, prompt-injection screening, skill-usage logging) behind the
harness.

## Contents

- `block-no-verify.sh` — PreToolUse(Bash): blocks `--no-verify`/`-n` on `git commit`, `HUSKY=0`/`HUSKY_SKIP_HOOKS`/`LEFTHOOK=0`/`LEFTHOOK_SKIP`/`GIT_CONFIG_*`/`core.hooksPath=` bypasses on `git commit`/`push`/`config`, direct commits to `main`, force-push to a protected branch, `git checkout/restore` on guard-layer files, and recursive-force `rm` on source directories; exit 2 blocks
  Windows drive-letter paths (`C:\…`, `C:/…`) and quoted paths with spaces
  are normalised before the branch is judged, so worktree commits on feature
  branches pass. A strict `&&` chain (`cd <repo> && git commit`) is judged only
  by the directories git actually runs in, so it passes from a `main` checkout
  when the `cd` lands on a feature branch; anything looser keeps the starting
  directory as a candidate.
- `block-env-access.sh`: PreToolUse(Bash): blocks commands that read or copy
  environment files.
- `block-no-verify.test.sh` — regression tests for the hook (run `bash .claude/hooks/block-no-verify.test.sh`).
- `post-edit-comment-check.sh` — PostToolUse(Edit\|Write), `.ts`/`.tsx`/`.js`/`.jsx`/`.mjs`/`.cjs` files only: flags change-narration comments (patterns from `.claude/comment-hygiene-patterns.txt`) and oversized (>5 line) comment blocks in the edited file via `hookSpecificOutput.additionalContext`; feedback-only, never blocks
- `protect-files.sh` — PreToolUse(Read\|Edit\|Write): normalizes Windows and relative paths, hard-blocks (exit 2) reads and writes to `.env*` (except `.env.example`/`.env.default`), secrets directories, and cert/credential files; asks for human approval on governance and CI/CD workflow writes; governance reads are permitted. Other protected files include (AGENTS.md/CLAUDE.md, `docs/CONSTITUTION.md`, `.claude/settings.json`, `.claude/hooks/*`, `.claude/agents/*`, `.mcp.json`, the harness manifest/verifier/regen scripts, `.claude/.harness-base/*`, `Dockerfile`, `.husky/*`/`.gitleaks.toml`)
- `session-context.sh` — SessionStart(startup\|resume\|clear\|compact): re-injects all of `docs/CONSTITUTION.md` if present, and a fixed list of always-on invariants (`AGENTS.md` is already loaded through the `CLAUDE.md` import; secrets guard, quality gate, feature-branch rule, protected files, architecture boundaries)
- `skill-usage-log.sh` — PostToolUse(`Skill`): appends a `timestamp\tskill-name` line to `.claude/skill-usage.log`; always exits 0; the data source for the `skill-audit` skill
- `stop-checks.sh`: Stop: typechecks and runs the tests of uncommitted
  changes within `STOP_GATE_LIMIT` seconds; exit 2 forces a fix, at most three
  times, then it reports `UNVERIFIED:`.
- `lib-stdin.sh`, `lib-json.sh`: bounded stdin read and JSON parsing shared by
  the hooks.
- `user-prompt-guard.cjs`: UserPromptSubmit: injection phrases emit advisory
  context; detected credentials or unreadable input block the prompt with exit 2.
- `verify.sh`: standalone verification gate (`pnpm build && pnpm check && pnpm test`); not wired to any event in `settings.json`, kept as a manual full-suite gate

## Connectivity

Every script here is inert on its own — `.claude/settings.json` is what
binds a script to a lifecycle event (matcher + command), and that binding
is what makes it a "hook" rather than a loose shell script. Most scripts
read the tool-call JSON from stdin (via an inline Node one-liner) to pull
`tool_input.file_path`/`command`/`prompt`; exit code conventions are
consistent across the set — `exit 2` blocks/forces a fix (stderr surfaces
to the model), a `permissionDecision: "ask"` JSON payload on stdout with
`exit 0` requires human approval, plain `exit 0` allows. `verify-harness.sh`
(one level up, in `.claude/`) treats every script in this folder as part of
the integrity-checked enforcement layer.

## Parent

[.claude](../README.md)
