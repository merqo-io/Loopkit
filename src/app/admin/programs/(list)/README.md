# (list)

## Purpose

The `/admin/programs` list. The route group adds no URL segment.

## Contents

- `page.tsx`: `AdminProgramsPage`, every vendor's programs sorted by last activity, rendered by `../programs-table.tsx` at the shared admin width (`ADMIN_MAIN`). Each row links to the program and to its vendor.
- `loading.tsx`: its skeleton, kept here so it does not wrap `[id]`.
- `admin-programs-page.dom.test.tsx`: page test, including the gap below the title on the page and its skeleton (the margin comes from `PageHeader`; overriding it removes the gap, since `space-y-*` cannot win against a child's margin).

## Parent

[programs](../README.md)
