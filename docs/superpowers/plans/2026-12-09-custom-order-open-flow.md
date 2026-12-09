# Custom order open flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The `/custom-order` wizard becomes four steps on the open page with a clean stepper, and the simple path (one colour, one size, no artwork) needs no input beyond the quantity.

**Architecture:** Three phases in one plan. Phase 1 changes the stage list, the shell and the stepper. Phase 2 adds chosen sizes and the automatic last cell as pure functions applied in the reducer, then the colour step UI. Phase 3 adds the «بدون طرح / طرح دارم» choice and the notes link. Pricing input, contracts and the create request read the same `colors[].sizes` as today.

**Tech Stack:** Next.js 16, HeroUI v3, Tailwind v4, ts-pattern, Zod, Bun tests (`node:test`, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-09-custom-order-open-flow-design.md`

## Global Constraints

- White page, flat, one accent, no `dark:`; options and fields carry `surface-secondary`; the price panel is unchanged.
- Step titles: «کلاه»، «رنگ‌ها»، «طرح»، «پرداخت». Step headings: «چه کلاهی می‌خواهید؟»، «چه رنگ و سایزی؟»، «طرح می‌خواهید؟»، «بازبینی و پرداخت».
- Copy: «خودکار»، «N عدد بیشتر از تعداد کل»، «حداقل یک سایز انتخاب کنید»، «حداقل یک جایگاه را انتخاب کنید»، «یکی را انتخاب کنید»، «بدون طرح»، «طرح دارم»، «+ افزودن توضیح»، «تغییر».
- Full-fabric nudge only when missing hats ≤ 10% of the colour's quantity (at least 1).
- Storage key stays `nexload.custom-order.draft.v1`; older drafts restore.
- «ادامه» is never disabled.
- Tests run from `apps/web`: `bun test src/modules/custom-orders`. The design-token check (`node ../../scripts/check-design-tokens.mjs`) flags "ring" and "outline" even in comments; it already fails on landing/search/site-chrome files outside this plan.
- The work stays uncommitted on `main` unless the owner asks (this session's practice).

## Review Focus

- Removing a chosen colour or size must return its quantity to the new last cell, never lose hats (Task 3 test).
- Lowering the total below the typed cells shows the over message and keeps «ادامه» explaining it (Task 3 test).
- A restored older draft (no `sizeIds`, no `decoration`) lands where it was, with its sizes and artwork state derived (Tasks 3 and 5 tests).
- Notes longer than 4,000 characters still block «ادامه», now on the «طرح» step (Task 1 test).
- With one colour and one size the step shows no input and the order still validates and prices (Task 4 test).

---

## Phase 1 — four steps on the open page

### Task 1: Four stages

**Files:** `_wizard-state.util.ts`, `_wizard-flow.util.ts`, `_step-review.comp.client.tsx`, `wizard.page.client.tsx`, tests `_wizard-state.util.test.ts`, `wizard.page.client.test.tsx`

**Interfaces:**
- Produces: `wizardStages = ["base", "matrix", "placements", "review"] as const`. `stageErrors("placements", …)` returns placement errors plus notes errors. `stageErrors("review", …)` is unchanged in content.

- [ ] Change the notes test to `stageErrors("placements", longNotes, …)` returning a `notes` error; add `firstInvalidStage` with long notes and a valid rest returns `"placements"`.
- [ ] Run `bun test src/modules/custom-orders`; expect FAIL (type error on `"notes"` or wrong stage).
- [ ] Remove the `notes` stage from `wizardStages`, `stageErrors`, `toPricingInput`'s stage match, the wizard's `match(stage)`, and the review's «ویرایش» for notes (it goes to `"placements"`). The notes field renders at the end of the placements step for now (`CustomOrderStepNotes` inside it); Task 6 turns it into a link.
- [ ] Run the tests; expect PASS.

### Task 2: The open shell and the stepper

**Files:** `wizard.page.client.tsx`, `_step-list.comp.client.tsx`, `_step-base.comp.client.tsx`, `_step-matrix.comp.client.tsx`, `_step-placements.comp.client.tsx`, `apps/web/src/styles/globals.css`, `docs/design/DESIGN-SKILLS.md`, new test `_step-list.comp.client.test.tsx`

**Interfaces:**
- Produces: `customOrderStageCopy: Record<WizardStage, { question: string; title: string }>` with the titles and headings of Global Constraints. `CustomOrderStepList({ current, onGoTo })` keeps its name and props.
- Produces: the `.form-open` scope in `globals.css`: inside it `.input`, `.input-group`, `.textarea` take `background-color: var(--surface-secondary)`, no border, no shadow; focus as in `.form-card`.

- [ ] Test `the stepper marks four steps and the current one`: render with `current="matrix"`; expect four `<li>`, `aria-current="step"` on «رنگ‌ها», a `<button>` for «کلاه», no button for «طرح», and the phone line «مرحلهٔ ۲ از ۴ · رنگ‌ها».
- [ ] Run it; expect FAIL. Implement the stepper per the spec (labels with number or check, a thin bar per step: accent for done and current, `surface-secondary` for future; on a phone the bars and the one line). Run; expect PASS.
- [ ] Shell: the wizard `section` drops `form-card bg-surface-secondary rounded-surface p-6 sm:p-8` and takes `form-open`; the heading shows `copy.question`, and the muted description line goes.
- [ ] Options: model and fabric tiles, colour toggles and quantity chips rest on `bg-surface-secondary` (hover `bg-surface-tertiary` on a fine pointer); placement rows lose their white card and sit on the page separated by space.
- [ ] Add to DESIGN-SKILLS «Forms and task pages»: «A multi-step builder (the custom order) is the exception to one card per form: it sits on the page; its options and fields carry the surface (`.form-open`), and its summary panel stays a panel. Spec: `docs/superpowers/specs/2026-12-09-custom-order-open-flow-design.md`.»
- [ ] Run tests, `npx tsc --noEmit -p .`, eslint on the module; look at 1440 and 390 in the browser (pane shown so the page hydrates).

## Phase 2 — colours and sizes, simple path first

### Task 3: Chosen sizes and the automatic last cell

**Files:** `_wizard-state.util.ts` (`WizardDraft`, `emptyDraft`, `matrixErrors`), new `_split.util.ts`, `_wizard-flow.util.ts` (`reduceWizard`), `_draft-storage.util.ts`, tests `_split.util.test.ts`, `_draft-storage.util.test.ts`, `_wizard-state.util.test.ts`

**Interfaces:**
- Produces: `WizardDraft.sizeIds: number[]` (chosen sizes, in the model's `allowedSizeIds` order); `emptyDraft.sizeIds = []`.
- Produces in `_split.util.ts`:
  - `splitCells(draft: WizardDraft): Array<{ code: string; sizeId: number }>`: chosen colours in draft order × `draft.sizeIds`;
  - `withAutoLastCell(draft: WizardDraft): WizardDraft`: drops size keys not in `sizeIds`, ensures every cell exists, sets the last cell to `max(0, totalQuantity − sum(other cells))`;
  - `splitOverBy(draft: WizardDraft): number`: `max(0, sum(all cells but the last) − totalQuantity)`.
- Produces: `reduceWizard` applies `withAutoLastCell` to the draft of `edit` and `restore`.
- Produces: `matrixErrors` adds `errors.sizes = "حداقل یک سایز انتخاب کنید"` when `sizeIds` is empty, and `errors.matrix = "N عدد بیشتر از تعداد کل"` when `splitOverBy > 0`.

- [ ] Tests in `_split.util.test.ts`:
  - `one colour and one size put the whole total in the only cell`: total 150 → `{ black: { 2: 150 } }`;
  - `the last cell takes the rest`: black/white × S/M, typed black S 40, black M 50, white S 20, total 150 → white M 40;
  - `typed cells over the total leave the last cell at zero`: typed 100 + 80 with total 150 → last 0, `splitOverBy` 30;
  - `removing a size returns its hats to the last cell`: from the 2×2 case remove S → black M 50, white M 100;
  - `adding a colour keeps typed cells and gives the new last cell the rest`.
- [ ] Test in `_draft-storage.util.test.ts`: `an older draft without sizeIds restores them from the sizes that hold hats`, in the model's size order.
- [ ] Test in `_wizard-state.util.test.ts`: `matrix needs a size` and `an over split names how many hats are over`.
- [ ] Run; expect FAIL. Implement. Run; expect PASS. Existing `toPricingInput`, `toCreateInput` and `addToColor` tests stay green (update fixtures with `sizeIds` where a draft literal is typed).

### Task 4: The colour step

**Files:** `_step-matrix.comp.client.tsx`, test `_step-matrix.comp.client.test.tsx`

**Interfaces:**
- Consumes: `splitCells`, `splitOverBy`, `draft.sizeIds` (Task 3).
- Produces: `boltNudge(quantity: number, capacity: number): number | null` in `_wizard-flow.util.ts`: the missing hats to the next full bolt when `0 < missing ≤ max(1, ⌊quantity × 0.1⌋)`, else `null` (also `null` when `quantity % capacity === 0`).

- [ ] Tests:
  - `one colour and one size show a sentence and no quantity input`: «۱۵۰ عدد مشکی، سایز M», no `<input` inside the split block;
  - `the last cell is a value captioned «خودکار», not an input`;
  - `only chosen sizes become columns`;
  - `an over split shows «۳۰ عدد بیشتر از تعداد کل»`;
  - `the total reads «۱۵۰ عدد» with «تغییر»`;
  - `boltNudge`: 150 of 160 → 10; 100 of 160 → `null`; 160 → `null`.
- [ ] Run; expect FAIL. Implement: colour chips and size chips (`ToggleButtonGroup` multiple, solid accent when selected), the sentence or the table of chosen cells (a phone: per colour a 2-column grid), the automatic cell, the over message, the total line with «تغییر» turning into the total field, the nudge from `boltNudge`. Remove `SplitProgress` and its tests. Run; expect PASS.

## Phase 3 — artwork only when wanted

### Task 5: The decoration choice

**Files:** `_wizard-state.util.ts` (`WizardDraft`, `placementErrors`), `_draft-storage.util.ts`, `_step-placements.comp.client.tsx`, tests in `_wizard-state.util.test.ts`, `_draft-storage.util.test.ts`, new `_step-placements.comp.client.test.tsx`

**Interfaces:**
- Produces: `WizardDraft.decoration: "none" | "custom" | null`; `emptyDraft.decoration = null`.
- Produces: `placementErrors` adds `errors.decoration = "یکی را انتخاب کنید"` for `null`, and `"حداقل یک جایگاه را انتخاب کنید"` for `"custom"` with no placement.
- Produces: restore keeps a stored `decoration`; without one, `"custom"` when placements exist, else `"none"`.

- [ ] Tests: the two errors; `"none"` with no placements passes; restore of an older draft with and without placements; the step renders the two tiles and hides the placements list until `"custom"`.
- [ ] Run; expect FAIL. Implement: two tiles (`RadioGroup` with `RadioTile`), «بدون طرح» clears `placements`, «طرح دارم» shows the placements list. Run; expect PASS.

### Task 6: Notes as a link

**Files:** `_step-placements.comp.client.tsx`, `_step-notes.comp.client.tsx`, test `_step-placements.comp.client.test.tsx`

- [ ] Tests: `notes are a «+ افزودن توضیح» button when empty`; `notes open by themselves when the draft has notes`.
- [ ] Run; expect FAIL. Implement with local `useState(draft.notes !== "")`; pressing the button opens the field and moves focus to it. A notes error opens it too. Run; expect PASS.

### Task 7: Verify

- [ ] From `apps/web`: `bun test`, `npx tsc --noEmit -p .`, `npx eslint src/modules/custom-orders`, the design-token check (no new findings in this module or `globals.css`).
- [ ] Browser, pane shown: at 1440 and 390, walk the simple path (one model, 150, one colour, one size, «بدون طرح», review), then a 2×2 split with an over case, then «طرح دارم». Save screenshots to `docs/superpowers/specs/assets/custom-order-open-*.jpg`.
