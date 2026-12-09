# Mobile shop filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the mobile shop filters in line with the grouped desktop filters: one scrolling promo row, and a tall white sheet with grey section cards.

**Architecture:** Presentation-only changes in `apps/web/src/modules/catalog`. The filter logic, the URL and the bottom bar stay as they are. The desktop panel keeps its look.

**Tech Stack:** Next.js 16, HeroUI v3, Tailwind v4, Bun tests (`node:test`).

**Spec:** `docs/superpowers/specs/2026-12-09-mobile-shop-filters-design.md`

## Global Constraints

- White page, no dark styles; brand colour only on selections and the main button.
- Flat forms: a `form-card` grey card, no lines, borderless fields.
- Price heading copy: «قیمت هر عدد (تومان)».
- Footer copy: «نمایش نتایج» and «پاک کردن».

## Review Focus

- A group with a selected tag must still open on mobile (test in Task 2).
- Chips on a grey card must stay visible: on a card they take the white surface.
- Desktop must not change: promo chips still wrap at `lg`, and season/material still open there.
- The tall sheet must keep its footer above the keyboard (existing `drawer-footer-safe-padding`).

---

### Task 1: Promo chips scroll in one row below `lg`

**Files:** Modify `apps/web/src/modules/catalog/_promo-chips.comp.client.tsx`

- [ ] The chip row is `flex gap-2 overflow-x-auto flex-nowrap lg:flex-wrap lg:overflow-visible`, chips `shrink-0`, with the scrollbar hidden.
- [ ] Check at 375 (one row) and 1440 (wrap).

### Task 2: The mobile filter sheet

**Files:**
- Modify: `_tag-groups.util.ts`, `_tag-groups.util.test.ts`, `_tag-fields.comp.client.tsx`, `_tag-chip.comp.client.tsx`, `_mobile-filters.comp.client.tsx`

**Interfaces:**
- `tagFilterGroups(tags, selected, options?: { startClosed?: boolean })`: with `startClosed`, `defaultOpen` is `selectedCount > 0`.
- `CatalogTagFields` gains `onCard?: boolean`, which sets `startClosed` and `TagChip onCard`.
- `TagChip` gains `onCard?: boolean`: its resting fill is `bg-surface` instead of `bg-surface-secondary`.

- [ ] Test `startClosed closes every group except one with a selection`: with `["cap"]`, only `style` is open.
- [ ] Run `bun test src/modules/catalog/_tag-groups.util.test.ts`; expect FAIL, then implement, then PASS.
- [ ] Sheet: `defaultSnapPoint={0.8}` (as the cart sheet); each section is a `form-card bg-surface-secondary rounded-card p-4` card, with `gap-3` between cards; the price section gets the heading «قیمت هر عدد (تومان)» and `hideHeader`; the apply button reads «نمایش نتایج».
- [ ] Run web `bun test`, `tsc`, eslint and the design-token check; verify at 375 and 1440.
