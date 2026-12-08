# Shop Header as Two Matching Steps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the `/shop` header band into breadcrumb → quantity ruler → labelled category rail → a count line that summarises both choices.

**Architecture:** Layout changes in `shop.page.server.tsx` and its skeleton; a label on `_category-rail.comp.client.tsx`; the count text comes from one pure helper used by `_toolbar.comp.client.tsx`.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, HeroUI, Bun test runner.

**Spec:** `docs/superpowers/specs/2026-12-08-shop-header-steps-design.md`

## Global Constraints

- The quantity ruler's look and behaviour do not change.
- `/shop` keeps a real `h1` («فروشگاه کلاه», `sr-only`).
- Copy is exact: «چه نوع کلاهی می‌خواهید؟», «قیمت تکی», «قیمت برای {n}+ عدد», «{count} مدل».
- Persian digits through `formatNumber` from `@/shared/lib`.

## Review Focus

- A `qty` in the URL between two stops (e.g. 10 with stops 6/12): the summary names the stop the ruler shows (6+), not 10.
- No quantity stops at all (ruler hidden): the summary drops the quantity phrase.
- A category with no CMS description: no empty paragraph.
- A long category title in the summary wraps instead of pushing the sort chips out.

---

### Task 1: Count summary helper + toolbar

**Files:**
- Create: `apps/web/src/modules/catalog/_result-summary.util.ts`
- Test: `apps/web/src/modules/catalog/_result-summary.util.test.ts`
- Modify: `apps/web/src/modules/catalog/_toolbar.comp.client.tsx`

**Interfaces:**
- Produces: `resultSummary(input: { categoryTitle: string | null; quantity: number; stops: readonly { quantity: number }[]; totalItems: number }): { count: string; detail: string | null }`

- [ ] Tests: 60 items, no category, qty 1, stops [6,12,24] → `{ count: "۶۰ مدل", detail: "قیمت تکی" }`; category «کلاه», qty 24 → `{ count: "۶۰ مدل کلاه", detail: "قیمت برای ۲۴+ عدد" }`; qty 10 with stops [6,12] → detail «قیمت برای ۶+ عدد»; no stops → `detail: null`.
- [ ] Run `bun test src/modules/catalog/_result-summary.util.test.ts`: FAIL (module missing).
- [ ] Implement; the toolbar's `h2` renders `count` semibold and `· detail` muted; the category title comes from `facets.categories` matched on `filters.category ?? routeCategory`.
- [ ] Run the helper test and `_toolbar.comp.client.test.tsx`: PASS.

### Task 2: Header layout, category label, skeleton

**Files:**
- Modify: `apps/web/src/modules/catalog/shop.page.server.tsx`, `_category-rail.comp.client.tsx`, `_shop.skeleton.tsx`

- [ ] Page: `h1` `sr-only` on `/shop`; on a category page visible at `type-section-title`, CMS description (only when present) in `text-muted type-caption`. Remove the price-range sentence. Stack breadcrumb, ruler, rail, results with one gap step (`mt-8`).
- [ ] Rail: label `p#category-rail-label` in the ruler's label classes (`type-caption mb-2 font-semibold`); `nav` uses `aria-labelledby="category-rail-label"`.
- [ ] Skeleton mirrors the new order and gaps.
- [ ] Verify: `pnpm --filter web check-types`, eslint on changed files, token check, `bun test src/modules/catalog`, and `/shop` + `/shop/c/hats` at 375px and desktop in the browser.
