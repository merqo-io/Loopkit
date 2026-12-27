# (overview)

## Purpose

The `/admin` landing page. The route group adds no URL segment.

## Contents

- `page.tsx`: `AdminOverviewPage`, platform totals and a recent cross-shop activity feed.
- `loading.tsx`: its skeleton. It sits in this group so it does not wrap the other admin routes, which would turn their `notFound()` into a 200.
- `admin-overview-page.dom.test.tsx`: page test.

## Parent

[admin](../README.md)
