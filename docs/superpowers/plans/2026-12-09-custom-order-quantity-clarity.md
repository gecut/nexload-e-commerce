# Custom order quantity clarity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A custom-order price that does not jump on the colour × size step, one quantity line, visible quantity discounts on step 1, and plain discount language.

**Architecture:** One pricing-input rule in `_wizard-state.util.ts`, one pure helper for the quantity chips in `_wizard-flow.util.ts`, then presentation changes in the step-1 and step-2 components and the estimator. Contracts, the CMS quote and the create request do not change.

**Tech Stack:** Next.js 16, HeroUI v3, Tailwind v4, ts-pattern, Bun tests (`node:test`, Testing Library).

**Spec:** `docs/superpowers/specs/2026-12-09-custom-order-quantity-clarity-design.md`

## Global Constraints

- White page, flat, `form-card` rules; brand colour only on selections, the progress fill and the main button.
- Customer copy never says «طاقه»; it says «پارچهٔ کامل».
- Quantity fields show Persian digits without grouping (`formatPaddedNumber(value, 1)`), and read input with `parseQuantityInput`.
- «ادامه» is never disabled.
- The design-token check (`node ../../scripts/check-design-tokens.mjs` from `apps/web`) flags the words "ring" and "outline" even in comments.

## Review Focus

- A partial split must price the total as one colour; a complete split must price the real colours (Task 1 tests both).
- A split larger than the total shows the over message, not a negative remainder (Task 3 test).
- A tier below the model minimum must not appear as a chip (Task 2 test).
- A white or very light swatch must be visible on `bg-surface` and on `bg-accent` (check at 1440 and 390).
- Restoring a draft whose split is incomplete lands on the matrix step with the step-1 price, not «—» (Task 1 covers the price; check in the browser).

---

### Task 1: The estimate prices the total until the split is complete

**Files:**
- Modify: `apps/web/src/modules/custom-orders/_wizard-state.util.ts` (`toPricingInput`)
- Test: `apps/web/src/modules/custom-orders/_wizard-state.util.test.ts`

**Interfaces:**
- Produces: `toPricingInput(stage, draft, catalog)` keeps its signature. For any stage after `base`, it returns the row sums only when their total equals `draft.totalQuantity`; otherwise the step-1 input (one colour, `draft.totalQuantity`), whose colour is the first chosen colour, else the fabric's first colour.

- [ ] Update the test `toPricingInput returns one color for base and row sums for matrix` so its matrix draft is a complete split.
- [ ] Add the test `toPricingInput prices the total as one colour while the split is incomplete`: `totalQuantity: 200`, `black` with 160; expect `colors` to equal `[{ colorCode: "black", quantity: 200 }]`.
- [ ] Add the test `toPricingInput prices the total when the split is over the total`: `totalQuantity: 100`, `black` 80 and `white` 40; expect one colour with 100.
- [ ] Run `bun test src/modules/custom-orders/_wizard-state.util.test.ts`; expect the two new tests to FAIL.
- [ ] Implement the rule in `toPricingInput`.
- [ ] Run the same command; expect PASS.

### Task 2: Step 1 shows the quantity choices

**Files:**
- Modify: `_wizard-flow.util.ts`, `_step-base.comp.client.tsx`
- Test: `_wizard-state.util.test.ts` (or a new `_wizard-flow.util.test.ts` beside it)

**Interfaces:**
- Produces: `quantityChoices(minimum: number, tiers: ReadonlyArray<{ discountBasisPoints: number; minimumQuantity: number }>): Array<{ discountBasisPoints: number | null; quantity: number }>`. It returns the minimum first (`discountBasisPoints: null`), then each tier whose `minimumQuantity` is above the minimum, in ascending order, with no more than four entries.

- [ ] Test `quantityChoices lists the minimum, then tiers above it`: minimum 20, tiers 100/5%, 200/8%, 500/12%, 1000/15%; expect quantities `[20, 100, 200, 500]` and discounts `[null, 500, 800, 1200]`.
- [ ] Test `quantityChoices drops tiers at or below the minimum`: minimum 100, tiers 50/3% and 100/5%, 200/8%; expect `[100, 200]`.
- [ ] Run the test; expect FAIL. Implement. Run again; expect PASS.
- [ ] In `_step-base.comp.client.tsx`:
  - model tiles in `grid-cols-2 sm:grid-cols-3` with an `aspect-[4/3]` image;
  - under the total field, a chip row from `quantityChoices`. Each chip is a `ToggleButton` (single selection, selected when `quantity === draft.totalQuantity`). It reads «N عدد», plus a second line «X٪ تخفیف» for a tier. The chip uses the filter-chip fill: `bg-surface` resting, `bg-accent text-accent-foreground` selected. Pressing a chip sets `totalQuantity`;
  - the total field shows Persian digits.
- [ ] Add a component test in `_step-base` (new `_step-base.comp.client.test.tsx`): pressing «۱۰۰ عدد» calls `onChange` with `totalQuantity: 100`.

### Task 3: Step 2 has one quantity line and plain discount copy

**Files:**
- Modify: `_step-matrix.comp.client.tsx`, `_estimator.comp.client.tsx`, `_color-size-table.comp.tsx`, `apps/web/src/styles/globals.css`
- Test: `_step-matrix.comp.client.test.tsx`

**Interfaces:**
- Produces: `isLightColor(hex: string): boolean` in `_wizard-flow.util.ts`: relative luminance above 0.85; an unreadable hex is `false`.
- Produces: the utility class `swatch-light-edge` in `globals.css`: an inset 1px `black/12%` box-shadow, with a `flat-exception` comment (content legibility).

- [ ] Replace the two remainder tests with:
  - `160 of 200 hats placed shows «۱۶۰ از ۲۰۰ تقسیم شد»`;
  - `a complete split shows «همه تقسیم شد»`;
  - `220 of 200 shows «۲۰ عدد بیشتر از تعداد کل»`.
- [ ] Update the add test to find the button «افزودن ۲۰ عدد» under the copy «با ۲۰ عدد دیگر از این رنگ، …٪ تخفیف پارچهٔ کامل».
- [ ] Test `isLightColor`: `#ffffff` and `#f5f5f0` are light; `#111111` and `#1e3a8a` are not; `"zz"` is not.
- [ ] Run `bun test src/modules/custom-orders`; expect the new tests to FAIL.
- [ ] Implement in `_step-matrix.comp.client.tsx`:
  - in place of the tone box and the bottom total field, one row on the card plane: a progress bar (`bg-surface` track, `bg-accent` fill, `rounded-full`, `role="progressbar"` with min/max/now), the text, and a compact «تعداد کل» field at its end;
  - colour toggles: selected `bg-accent text-accent-foreground font-semibold`;
  - `Swatch` adds `swatch-light-edge` when `isLightColor(hex)`;
  - the phone layout puts each colour's sizes in `grid grid-cols-2 gap-3`;
  - cells and the total show Persian digits;
  - `BoltLine` copy as in the spec.
- [ ] In `_estimator.comp.client.tsx` and `_color-size-table.comp.tsx`, «طاقهٔ کامل» becomes «پارچهٔ کامل».
- [ ] Run web `bun test`, `pnpm --filter web check-types` (or `tsc` in `apps/web`), eslint on the module and the design-token check.
- [ ] In the browser (pane shown, so the page hydrates), check steps 1 and 2 at 1440 and 390. Choose 150 hats, then split 130 and then 150. The price must stay on the step-1 value until the split completes. Save screenshots to `docs/superpowers/specs/assets/custom-order-*.jpg`.
