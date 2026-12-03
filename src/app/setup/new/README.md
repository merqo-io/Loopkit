# setup/new

## Purpose

`/setup/new`: create a program. Shows the create form when the plan allows another active program, a plain wall at the limit (direct URL hits), and first-run copy for a vendor with no programs.

## Contents

- `page.tsx` - server page; picks create vs upsell with `resolveNewView` from `../setup-view.ts`.

At the limit the wall says the plan includes one program and that more come with Pro, with a "Back to your cards" button to `/setup` and a secondary "See Pro" link to `/dashboard/plan`.
