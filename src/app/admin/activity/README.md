# activity

## Purpose

Admin Activity tab: a read-only, filtered and paged view of the `admin_audit` trail.

## Contents

- `page.tsx`: `AdminActivityLogPage`: parses the URL with `parseAdminActivityParams` (action, from, to, vendor, page), loads one page with `listActivity` (`@/lib/admin-activity`) and renders `@merqo/ui`'s `AdminActivityPage`. A failed read shows the failed state, not an empty log.
- `loading.tsx`: route skeleton (`AdminLoadingShell`).
- `activity-page.dom.test.tsx`: the gate, the filters passed to the loader, retired action names and the failed state.

## Vendor filter

`?vendor=<uuid>` narrows the log to rows the vendor made, rows about them, and rows about their programs or those programs' cards. A value that is not a UUID gives an empty log. The vendor page links here with it.

## Links

Program and card rows link to the program. Provisioning, Pro status and upgrade rows are about a vendor, and link to the vendor page when that vendor owns a program.

## Parent

[admin](../README.md)

Each page exports its own `metadata.title`, shown through the root `loopkit | %s` template. UI copy is plain: no emoji, no em dashes, no contractions in errors.
