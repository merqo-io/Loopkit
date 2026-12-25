# e2e

## Purpose

Playwright end-to-end smoke tests — runnable with only `pnpm dev` +
`playwright install`, no Supabase provisioning required.

## Contents

- `route-protection.spec.ts` — signed-out route protection: `/dashboard`, `/dashboard/customers`, and `/setup` redirect to `/login`; `/admin` 404s rather than revealing the route exists; `/c` without `?v=` and `/earn` without `?order=` (copy: "This link is incomplete. Ask the shop for a new one.") render their no-DB-call fallback copy instead of attempting a lookup. Like `smoke.spec.ts`, runnable without Supabase provisioning — middleware's `getUser()` resolves `user: null` locally with no session cookie, so these gates fire without a live DB.
- `smoke.spec.ts` — public smoke: the landing page renders its hero heading and "Join the waitlist" link; `/login` renders its "Continue with Google" button. The hero heading locator (here and in `csp.spec.ts`) accepts either hyphen in "one-time", because the hero uses a non-breaking hyphen (U+2011)
- `signed-in-smoke.spec.ts`: signed in as an admin vendor with MFA cleared (`aal2`), `renderSmoke` over every dashboard (including the Customers referrals route and the old referrals/settings redirects), setup (`/setup` and `/setup/new`) and admin page, failing on a 5xx, error boundary, page error, CSP violation or 404; a password-only (`aal1`) admin session is sent to `/mfa`. It also signs in as a plain vendor and asserts that each vendor dashboard page heading (overview aside) keeps at least 24px above the content below it at 390px and 1280px, serving one program, card and customer to the pages that need them. It starts the stand-in below itself and runs in its own Playwright project after the others. The other tests see empty data, not seeded rows.
- `core-flow.spec.ts`: the core path end to end against a stateful stand-in: the vendor creates a stamp card at `/setup/new`, a customer in a separate browser context opens `/c?v=<vendor>`, enters a phone number and picks a birthday with the shared Select, then the vendor looks the number up at `/dashboard/counter` and adds a stamp; asserts the stored program, card, birthday and the on-screen `0 / 5` to `1 / 5` stamp count. It runs in its own `core-flow` Playwright project after `signed-in`, because it binds the same stand-in port. Camera scanning is not driven; the counter's phone lookup stands in for it. It then opens the counter in touch contexts at 390px and 1280px and asserts the scan hero is at least 208px and 256px high, its icon, label and caption do not overlap, its four corner brackets sit in the corners and the "Look up" button stays at least 44px.
- `setup-wizard.spec.ts`: walks `/setup/new` at a 390px viewport; asserts the preview and the pinned Next button on each step, no horizontal scroll, the Next hint, a mid-wizard reload keeping step and draft, browser Back, on Type the free selected-card summary with the collapsed Pro teaser linking to the plan page, and on Rules the closed "More options" disclosure opening with the last field clear of the Create bar; writes screenshots to `SETUP_WIZARD_SHOTS` (default: the OS temp dir). Own `setup-wizard` project after `core-flow` (same stand-in port).
- `mock-supabase.ts`: not a spec; a small `http` server standing in for GoTrue and PostgREST, honouring `offset`/`limit` and the app's keyset cursors so paged reads end, plus `signedInCookie()`, which builds the Supabase auth cookie for a signed-in session.

## Parent

[LoopKit](../README.md)

- `csp.spec.ts`: in CI (production build) `/login` serves a nonce CSP with nonced scripts and no violations, and `/` keeps the static policy.

`route-protection.spec.ts` checks that `/c` without `?v=` shows the next-step message and a link home, and no form.
