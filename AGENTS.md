<!-- protostar: nextjs@7.2.2 -->

# AGENTS.md — LoopKit

> STOP — This project diverges from the stock Protostar Next.js stack on
> the data layer only. Auth/DB/realtime are **Supabase** (`@supabase/ssr`), not
> better-auth + Drizzle. Authorization is enforced in Postgres via **RLS**, not
> an app repository layer. Runtime matches tc: Next 16, route protection in
> `src/proxy.ts`, and `cookies()`/`headers()`/`params`/`searchParams` are async.

## What LoopKit is

Standalone digital stamp-card loyalty for SG small vendors; a merqo kit; owns
the `loopkit` schema in the shared Supabase project; reports metrics to merqo
over HTTP.

## Stack

Next.js 16 · App Router · Turbopack · TypeScript strict · Tailwind v4 · shadcn/ui
(new-york) · React Hook Form · Zod · Supabase (`@supabase/ssr`) · Vitest ·
pnpm 11 · Node ≥24.22.1 · deploy target: Vercel

## Commands

```bash
pnpm dev          # dev server — http://localhost:3000
pnpm build        # production build
pnpm test         # run test suite (vitest)
pnpm test:mutation # stryker mutation testing (scoped to src/lib; advisory)
pnpm test:e2e     # playwright e2e smoke (needs local Supabase up)
pnpm check        # prettier --check + eslint + tsc --noEmit
pnpm format       # prettier --write
```

## File layout and data model

Source map: `docs/FILE-LAYOUT.md`. Schema and feature notes: `docs/DATA-MODEL.md`.
Specs and plans: `docs/superpowers/{specs,plans}/`.

## Rules (always)

- TypeScript strict — no `any`, no `@ts-ignore`.
- Validate all user input with Zod at every boundary (forms + server actions).
- Authorization lives in **RLS policies**, not in app code. Never widen a policy
  to "fix" a query — fix the query or the session instead.
- Use the **service-role client only** in Server Actions / Route Handlers, never
  in client components. It bypasses RLS.
- No secrets in `NEXT_PUBLIC_*`. `NEXT_PUBLIC_SUPABASE_*` are inlined at build —
  rebuild after changing them.
- `@supabase/ssr` and `@supabase/supabase-js` versions must stay compatible
  (check `package.json`) or every query degrades to `never`.
- All Supabase clients (`src/lib/supabase/{client,server,middleware}.ts`) are
  scoped to `db: { schema: "loopkit" }` — LoopKit owns that schema in the
  shared merqo Supabase project and must never read/write another kit's schema
  (e.g. QKit's) directly. Cross-kit data goes over HTTP (the merqo metrics API),
  not a cross-schema query.
- After every new migration, update the matching file in `src/lib/db-types/` by
  hand — keep the `loopkit` schema key in sync everywhere it's referenced.
- Protostar has **no Supabase support**. Do **not** run `protostar:add (auth)` or
  `(database)` — they install better-auth / Drizzle and will break RLS.

## AI Harness

Binding invariants and protected files: `docs/CONSTITUTION.md`. Hooks, permissions,
git hooks and skill security: `docs/harness.md`; project notes:
`docs/meta/ai-harness-reference.md`; CI jobs: `.github/workflows/README.md`.

- Never read or write secret files. Edits to governance files and CI/CD need human approval.
- `regen-harness.sh` is human-run only; an agent must not re-bless its own baseline.
- Dependency-audit suppressions expire and go only in `.claude/dep-audit-allow.txt`.

Adoption history: `docs/meta/templatecentral-adoption-log.md`.

## Git Workflow

- Branch `feat/*` or `fix/*` from an up-to-date `staging`; open the PR into `staging` (squash is fine).
- After merge, test on `loopkit-staging.merqo.io`, not `*.vercel.app`: the sign-in cookie only works on `merqo.io` hosts.
- Promote with a PR `staging` -> `main` merged as a **merge commit** (never squash or
  rebase), so `staging-sync` can fast-forward `staging`.
- Never commit directly to `main` or `staging`.

## Project-Specific Notes

Detail for each: `docs/DATA-MODEL.md`.

- **No own Telegram bot.** Vendor and customer alerts go through merqo's shared bot
  via `src/lib/merqo-customer-notify.ts`. A missing connection or send failure is
  caught and logged, never surfaced to `redeemAction`; a customer without a merqo
  connection is a silent no-op, not a bug.
- **Customer-notify toggle** (`loopkit.vendor_notify_settings`): no row means on. Skip
  the call only when a row exists AND the flag is explicitly `false`.
- **Referrals** (`loopkit.referral_hosts`) are credit-routing on an existing program,
  not a sixth engine `type`.
- **`admin_audit`** is insert-only and kept 5 years.

<!-- [[post-harness]] — reserved for trace capture and meta-harness integration -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
