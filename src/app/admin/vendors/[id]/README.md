# [id]

## Purpose

Read-only page for one vendor. An id that is not a UUID, or that owns no program,
is not found.

## Contents

- `page.tsx`: `AdminVendorDetailPage`, `@merqo/ui`'s `AdminVendorPage` over `loadVendor`: six key facts, the switched-on quiet programs under Needs attention, the programs panel and recent activity. A failed stall-name read adds a notice; a failed LoopKit read shows the shared failed state.
- `programs-panel.tsx`: `ProgramsPanel`: each program's name, on or off, health and customer count, linking to the program.
- `loading.tsx`: its skeleton.

## Parent

[vendors](../README.md)
