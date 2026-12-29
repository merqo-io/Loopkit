# (list)

## Purpose

The `/admin/vendors` list. The route group adds no URL segment.

## Contents

- `page.tsx`: `AdminVendorsPage`, `@merqo/ui`'s `AdminVendorList` over `listVendors`: stall name linking to the vendor page, email, program count, how many switched-on programs are quiet, last activity and tier; search by email, stall name or ID. There is no status column because LoopKit has no vendor health rule; the quiet count applies the program rule.
- `vendors-columns.dom.test.tsx`: the "Needs a look" and "Last activity" cells.
- `loading.tsx`: its skeleton, kept here so it does not wrap `[id]`.

## Parent

[vendors](../README.md)
