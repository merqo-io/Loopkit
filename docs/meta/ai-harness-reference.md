# AI harness reference

Hook-by-hook detail moved out of `AGENTS.md`. Manifest: `.claude/harness.json`;
project skills: `.claude/skills/`.

- **PreToolUse (Read|Edit|Write):** normalize Windows and relative paths;
  hard-block secret-file reads and writes (environment files except the blank
  templates, secret directories and certificate/credential files). Governance
  and CI/CD writes require human approval; their reads are allowed. Ordinary
  application code, skills and specifications remain unrestricted. The Bash
  guard continues to block hook bypasses, protected-branch force pushes and
  destructive guard edits.
- **UserPromptSubmit:** credential-shaped input is blocked; injection-phrase
  matches produce advisory context so quoted security research can proceed.
- **PostToolUse:** flags change-narration comments after every Edit/Write, and
  logs skill use. Feedback-only.
- **Stop hook:** typechecks and tests uncommitted changes; exit 2 feeds
  failures to Claude via stderr; exit 0 on pass.
- **Git hooks (lefthook, `lefthook.yml`):** pre-commit formats and lints staged
  files and scans them for secrets; commit-msg enforces Conventional Commits;
  pre-push runs the harness integrity check and the gates. `.husky/` serves only
  clones whose `core.hooksPath` still points at it.
- **CI (GitHub Actions):** hard gate on changed-line coverage (`diff-cover`
  at least 80%), lockfile-in-sync (`--frozen-lockfile`), a changelog-touched
  check, a readme-freshness check, harness integrity, and (via `security.yml`)
  a redacted gitleaks scan of the current commit range + the fail-closed
  dependency gate `.claude/ci-gates.sh deps` (`pnpm audit` at any severity, production and dev dependencies, and
  tool, network or parse failure; the only suppression path is the expiring
  `.claude/dep-audit-allow.txt`, which `protect-files.sh` asks before editing).

Template adoption history: `templatecentral-adoption-log.md`.
