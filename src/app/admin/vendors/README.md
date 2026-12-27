# vendors

## Purpose

Admin vendors console: a read-only vendor list and one page per vendor. A vendor
is a user who owns at least one program. Plans are changed in the merqo admin,
not here.

## Contents

- `(list)/`: the `/admin/vendors` list and its skeleton (see its README).
- `[id]/`: the `/admin/vendors/[id]` vendor page (see its README).
- `vendor-pages.dom.test.tsx`: both pages over a fake Supabase client: rows, quiet programs, links, not-found, the admin gate, stall-name failure, failed reads, and totals past one capped response.

## Parent

[admin](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.
