# components

## Purpose

Client-side auth UI.

Shared controls and `cn` used by this folder's modules are imported from `@merqo/ui/primitives`.

## Contents

- `login-form.tsx` — `LoginForm`: `@merqo/ui`'s `AuthShell` around the shared
  `LoginForm` (Google OAuth with `hl=en`, email/password sign-in and sign-up,
  forgot password). This file only supplies the Supabase calls, the LoopKit
  wordmark and tagline, and copy. Sign-up with no session shows the shared
  "Check your email" panel; a sent reset link shows an inline status line;
  `?error=link` (from `/auth/confirm/verify`) seeds the expired-link message
  and `?mode=signup` starts in sign-up. Every failure goes through
  `authErrorMessage`, so raw provider text is never shown (a duplicate account
  gets the same neutral sign-up line as any other failure; sign-in does name an
  unconfirmed email and a rate limit, since Supabase reports an unconfirmed
  email only after the password is right). Once a confirmation or reset link is
  sent the shell heading reads "Check your inbox". The raw error is
  logged. Controls are 44px and work by touch. Same two sign-in paths as QKit,
  no third; a name+phone onboarding option (anonymous session, no account
  recovery) was removed 2026-09-01 for this reason, see
  `docs/superpowers/specs/2026-07-11-vendor-phone-onboarding-design.md`.
  During a festival run `AuthShell` also carries `FestiveLoginDecoration` and a
  `FestiveMotif` beside the wordmark and on the card corner, none given `now`,
  so only the device clock decides.
- `login-form.dom.test.tsx` — jsdom tests for the above, with touch taps on the
  sign-in, forgot-password and back-to-sign-in actions.
- `reset-password-form.tsx` — `ResetPasswordForm`: `AuthShell` around the
  shared `ResetPasswordForm` on an active recovery session. Calls
  `supabase.auth.updateUser`, then redirects to `/dashboard`. Length is 8 to 72;
  errors map through `authErrorMessage(error, "update")`, so a weak password
  names the rule that failed. The requirements hint is the shared
  `PasswordRequirementsHint`.
- `reset-password-form.dom.test.tsx` — jsdom tests for the above.

## Shared package note

`google-mark.tsx` moved to `@merqo/ui` (v0.31.0) as `GoogleMark` — it was byte-identical in all five repos.

`navigatingAway`, `authErrorMessage` and `PasswordRequirementsHint` come from `@merqo/ui`. The local weak-password helper was removed in favour of the shared `weakPasswordMessage`.

## Parent

[auth](../README.md)
