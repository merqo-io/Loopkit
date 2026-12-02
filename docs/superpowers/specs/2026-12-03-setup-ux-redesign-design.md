# loopkit card setup redesign: design spec (2026-12-03)

Target: loopkit `/setup/new` wizard (Type → Basics → Rules + live preview) and the shared SetupForm used by Edit / Change type (`replacingId`) / Prep replacement (`prepping`).
Source critique: 23/40 (Acceptable). Mode: Operate (hawker vendor, phone, interrupted sessions).
Owner decisions: mobile + interruptions first; Pro options = collapsed teaser; missing parts built locally now (upstream to merqo-ui later); all 5 slices this round.

## Principles

1. One decision at a time; required first, optional behind "More options (you can change these later)".
2. Free path is the default path. Pro is a single quiet teaser, never a selectable dead end.
3. Never lose typed work: draft persists, type switch keeps name + reward.
4. Thumb-reachable primary action on mobile; preview visible on every step.
5. Plain words a hawker would use; no internal jargon in labels.
6. @merqo/ui tokens and parts; no hardcoded colours, arbitrary text sizes or forced h-11/h-12 rounded-xl.

## Slice A: mobile + interruptions (setup-form.tsx, use-setup-form-state.ts, preview-card.tsx, new sticky-action-bar.tsx, e2e/setup-wizard.spec.ts)

- Compact preview on every step at <lg; desktop sticky column unchanged.
- `StickyActionBar` (exported): sticky bottom + safe-area on mobile, plain row on lg+. Used for Type and Basics footers.
- Next on Basics explains what's missing (hint or focus-first-invalid), accessible.
- Create-flow draft in localStorage (fields + step), try/catch, cleared on successful create. None for edit/replace/prep.
- `?step=type|basics|rules`, push so Back goes to previous step; invalid → type; rules with invalid basics → basics.
- Stepper aria-current="step". preview-card progress: font-mono → tabular-nums.

## Slice C: dead end (setup/page.tsx, new/page.tsx)

- At plan limit, /setup shows "More programs with Pro" teaser line instead of a live "+ New program"; reuse the existing limit helper.
- Direct /setup/new at limit: plain copy + "Back to your cards".
- Tokens: no emerald hardcode / text-[0.6rem]; SURFACE/ElevatedCard + CARD_TITLE/SECTION_TITLE.

## Slice D: Basics conformance (setup-basics-fields.tsx, schedule-retirement-form.tsx, edit-impact-dialog.tsx)

- LABEL instead of local labelClass; default merqo Input sizing (≥44px); presets with aria-pressed; units/errors associated (FormError / role=alert).

## Slice B: Rules disclosure (setup-rules-fields.tsx, setup-points-fields.tsx) — after A

- Rules section order (create flow): required/primary controls first; everything optional (head start, card expiry, reward expiry, reward cost, carry-over, birthday bonus where shown) inside one disclosure "More options (you can change these later)", closed by default in create flow, open (or flat) in edit/replace/prep so existing values stay visible.
- Disclosure auto-opens if it contains a field with a validation error.
- Optional `advanced?: ReactNode` prop rendered at the top of the disclosure, so slice E can move Stamp mark / Stamp style in.
- Back + Create footer uses A's StickyActionBar (create flow); drop the duplicate full-width Back; Create button uses standard merqo Button size (no h-12 rounded-xl).
- Plain copy: "Head start" → "Start customers with free stamps" (explain: "e.g. 2 of 10 already stamped, so they come back sooner"); "carry-over" → "Keep customers' current stamps"; "Card expires after (days, optional)" → "Card resets after (days)" with hint; "Reward cost" → "What the reward costs you (optional, for your reports)". Section description plain.
- Head-start % input ≥44px; % suffix associated; error `<p>` role=alert / FormError. Points fields: presets aria-pressed, unit suffix associated, tokens.
- Commit this spec to `docs/superpowers/specs/2026-12-03-setup-ux-redesign-design.md`.

## Slice E: type step + Pro teaser (setup-form.tsx, use-setup-form-state.ts, card-type-picker.ts) — after A

- Family tiles: free families as selectable tiles (aria-pressed). Families not in `allowedFamilies` are NOT tiles: one collapsed row "Unlock more card types with Pro" (expandable to show names + one-line description each, read-only, aria-disabled, no click-select). Upgrade link only if an app route exists. Same for style tiles.
- Paid vendors (all allowed) see all tiles as today, no teaser.
- Stamp style: free styles as ToggleGroup items; locked ones not items — one teaser line "More stamp looks with Pro". Custom colour: if not allowed, ColorPicker disabled with the same teaser voice (replace "not available yet").
- Remove local ProBadge and bare Lock icon usage; one consistent lock treatment (lucide Lock + "Pro" text at standard text-xs, from tokens).
- `pickStyle` keeps name and rewardText (resets only type-specific fields); applies to Change type too.
- Plain family/style names and descriptions in card-type-picker.ts: Stamp Card ("Customers collect stamps for a free item"), Growth → "Progress card" ("A picture fills up each visit: flame, plant or cup"), Points Club → "Points card", Chance Card → "Lucky draw card". Keep keys and DB types unchanged.
- Move "Show advanced options (stamp mark)" link + Stamp mark Section + Stamp style Section into Rules' `advanced` slot in the create flow; edit/replace/prep keep them visible.
- Server-side Pro enforcement (server action / RLS) stays untouched; UI change only.

## Out of scope (follow-ups)

- Upstream Stepper, ChoiceTile(locked), ProLock-in-button, StickyActionBar, ToggleRow to merqo-ui and bump pin.
- Pricing/upgrade page if none exists.

## Verification

- Each slice: pnpm check, pnpm test --run, pnpm test:e2e, diff-cover ≥80%.
- Final: Chrome check on loopkit-staging.merqo.io (desktop): /setup teaser at limit, edit page with Rules disclosure, migrate page; 390px via Playwright screenshots from e2e/setup-wizard.spec.ts.

## Sweep corrections (2026-12-03, supersede text above where they conflict)

Copy (B):

- Card expiry: "Card runs out after (days)", hint "Counted from the day a customer joins. When it runs out they start a fresh card from zero. Leave blank to never run out." (clock starts at join, restarts only on regenerate; 0012 lifecycle, stamp-actions.ts:37-47).
- Reward-expiry tooltip (setup-rules-fields.tsx ~161-163): "Counted from the day the customer earns the reward." (current text wrongly says inactivity).
- Head start: "Give new customers free stamps to start" (plant: "Start new customers part-way"), hint "e.g. 2 of 10 already stamped, so they come back sooner. Only for customers who join from now on."
- Carry-over: "Keep customers' stamps on the new card", hint "Off: everyone starts the new card from zero."
- Reward cost: "What one reward costs you (SGD, optional)", hint "Only you see this, on your dashboard." Show ONLY in edit (create/change-type/prep never persist it: actions.ts:130,144).
  Disclosure (B): native <details>/<summary> so closed fields still submit; inputs never unmount (uncontrolled defaultValue expiry fields). Auto-open via capture-phase `invalid` listener on the form/details. Server errors stay a single state.error near the action bar.
  Type step (E):
- typeLabels (setup-form.tsx ~43-52) renamed in step with card-type-picker.ts.
- Non-edit flows (create, change type, prep, draft restore): if the current type/style/colour is not allowed, fall back to the first allowed family, `dots` style, default colour.
- When only one family is allowed (free), show it as the already-selected choice (summary, not a lone tile) plus the Pro teaser; hide a stamp-style group with a single item.
- Teaser links to /dashboard/plan (owner chose "Unlock with Pro"); update setup README's "never ask the vendor to upgrade" note to match. actions.ts server gate (mechanicGateError, actions.ts:30-47) unchanged; its error copy may stay.
  Sequencing: setup-form.dom.test.tsx is shared (A, D?, B, E edit it). Run B, then E (each rebases on latest staging); B puts new tests in setup-rules-fields.dom.test.tsx where possible. core-flow.spec.ts:205-206 keeps "Next: Rules" and "Create card".
