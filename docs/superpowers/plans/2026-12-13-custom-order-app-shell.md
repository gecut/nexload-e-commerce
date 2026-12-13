# Custom-order App Shell (phones) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Below `lg` (64rem) `/custom-order` becomes a full-screen app shell: fixed top bar, an inner-scrolling step area, the price bar as the last row, and the phone's Back button stepping back.

**Architecture:** The server route renders a `data-app-shell` frame (`max-lg:fixed max-lg:inset-0 flex column`) so the skeleton, empty states and wizard all live in it from first paint. `globals.css` hides the site chrome and locks page scroll under `body:has([data-app-shell])` below 64rem. The client wizard becomes a flex column below `lg`, with the step body as the only scroll area. A small history hook keeps browser history in step with the wizard stage.

**Tech Stack:** Next.js App Router, React 19, HeroUI v3, Tailwind v4 (`@utility`, `max-lg:` variants), ts-pattern, bun test with `renderToStaticMarkup`.

**Spec:** `docs/superpowers/specs/2026-12-13-custom-order-app-shell-design.md`

## Global Constraints

- From `lg` (64rem) up, nothing changes visually: same grid, aside, PageHeader, step button row, header, footer.
- Page background `#ffffff`; no `dark:`; flat design. `pnpm lint:tokens` forbids `font-bold`, arbitrary sizes like `gap-[8cqi]`, and the words "shadow"/"border" in comments except `flat-exception:` notes.
- Branch on unions with `match(...).exhaustive()`; no `switch`; no `console.*`.
- File names follow nexload-way roles: `_<what>.comp.tsx`, `_<what>.hook.client.ts`, `_<what>.util.ts`; named exports only.
- Icons from `@solar-icons/react-perf` (Linear). RTL: logical properties (`ps/pe/ms/me/start/end`). "Back" in RTL points right (`AltArrowRight`).
- Copy (Persian, exact): top bar title «سفارش اختصاصی کلاه»; exit link `aria-label="خروج از سفارش اختصاصی"`; back arrow `aria-label="مرحلهٔ قبل"`.
- Touch targets ≥ 44px (`min-h-control` / `size-11`).

## Review Focus

- iPhone home indicator: the price bar keeps `purchase-bar-safe-padding`; the top bar adds `padding-top: env(safe-area-inset-top)`. Test: the app bar markup carries the safe-top utility.
- Body scroll / rubber-band behind the shell: `html`, `body` get `overflow: hidden; overscroll-behavior: none` only below 64rem and only with `[data-app-shell]`. Verified in the browser (Task 4): `document.scrollingElement.scrollHeight === innerHeight`.
- Long step: the scroll area resets to the top on each stage change, so a new step never opens mid-way. Verified in the browser (Task 4).
- Back button after an in-app back move (stepper, arrow, pay revealing an invalid step): history must not keep stale later entries, or Back would jump forward. Pinned by `historyMove` tests (Task 3).
- Load / error states: the empty states and the skeleton render inside the shell with the exit link, so a phone visitor is never stuck without a way out. Test: route shell markup contains the exit link (Task 1).

---

### Task 1: Route shell, app bar and chrome hiding

**Files:**
- Create: `apps/web/src/modules/custom-orders/_app-bar.comp.tsx`
- Create: `apps/web/src/modules/custom-orders/_app-bar.comp.test.tsx`
- Modify: `apps/web/src/modules/custom-orders/wizard-route.page.server.tsx`
- Modify: `apps/web/src/app/(storefront)/custom-order/page.tsx` (re-export `viewport`)
- Modify: `apps/web/src/modules/custom-orders/server.ts` (export the viewport)
- Modify: `apps/web/src/modules/site-chrome/_header-bar.comp.client.tsx` (`data-site-header=""` on `<header>`)
- Modify: `apps/web/src/modules/site-chrome/header.comp.server.tsx:124` (`data-site-header=""` on the fallback `<header>`)
- Modify: `apps/web/src/modules/contact-channels/contact-fab.comp.client.tsx:48` (`data-contact-fab=""`)
- Modify: `apps/web/src/modules/custom-orders/_wizard.skeleton.tsx` (phone shape inside the shell)
- Modify: `apps/web/src/styles/globals.css`
- Test: `apps/web/src/modules/custom-orders/wizard-route.page.server.test.ts`

**Interfaces:**
- Produces: `CustomOrderAppBar(): JSX.Element` (server-safe, no props); `customOrderViewport: Viewport` = `{ interactiveWidget: "resizes-content" }`; the DOM contract `[data-app-shell]`, `[data-site-header]`, `[data-contact-fab]`; the shell's content slot is a `flex min-h-0 flex-1 flex-col` element that Task 2's wizard root fills.

- [ ] **Step 1: Write failing tests**

`_app-bar.comp.test.tsx` (renderToStaticMarkup):
- `test("the app bar names the page and links out to the home page")`: markup contains `<h1` with «سفارش اختصاصی کلاه», an `<a href="/"` with `aria-label="خروج از سفارش اختصاصی"`, and the class `lg:hidden` on the root.
- `test("the app bar clears the top safe area")`: root class contains `app-bar-safe-padding`.

`wizard-route.page.server.test.ts`, add:
- `test("/custom-order lets Android shrink the page above the keyboard")`: the route module's `viewport` export deep-equals `{ interactiveWidget: "resizes-content" }`.

- [ ] **Step 2: Run them, expect FAIL**

Run: `cd apps/web && bun test src/modules/custom-orders/_app-bar.comp.test.tsx src/modules/custom-orders/wizard-route.page.server.test.ts`
Expected: FAIL (module not found / `viewport` undefined).

- [ ] **Step 3: Implement**

- `_app-bar.comp.tsx`: `<div className="app-bar-safe-padding shrink-0 lg:hidden">` holding a `site-container` row `flex min-h-14 items-center justify-between gap-3`: `h1.type-card-title` (or the nearest existing title type) «سفارش اختصاصی کلاه», and a `next/link` to `/` styled as an icon button (`size-11 grid place-items-center rounded-full`), icon `CloseCircle` from `@solar-icons/react-perf/category/ui/Linear` (fall back to `Close` if that name is missing), `aria-hidden` on the icon.
- `globals.css`:
  - `@utility app-bar-safe-padding { padding-top: env(safe-area-inset-top, 0px); }`
  - In `@layer base`, a block for `width < 64rem`: `html:has([data-app-shell])` gets `background: var(--background)`, and it and `body` get `overflow: hidden; overscroll-behavior: none`; `body:has([data-app-shell]) :is([data-top-banner], [data-site-header], [data-site-footer], [data-contact-fab]) { display: none; }`. Comment it in plain words (no "shadow"/"border").
- `wizard-route.page.server.tsx`: root becomes `<div data-app-shell="" className="bg-background flex flex-col max-lg:fixed max-lg:inset-0 lg:pb-section lg:pt-header-clear">`, then `<CustomOrderAppBar />`, then `<div className="flex min-h-0 flex-1 flex-col lg:site-container">` with `PageHeader` given `className="mb-8 hidden lg:block"` (keep its `h1` for desktop) and the `Suspense`. Wrap each `EmptyState` in a `max-lg:site-container max-lg:pt-6` div so it keeps the gutter on a phone. Update the doc comment.
- Export `export const customOrderViewport: Viewport = { interactiveWidget: "resizes-content" };` from the route module, add it to `server.ts`, and re-export it as `viewport` in `app/(storefront)/custom-order/page.tsx`.
- Add the three data attributes listed under Files.
- `_wizard.skeleton.tsx`: on a phone wrap the left column content in `max-lg:site-container max-lg:pt-3`, and add a `lg:hidden` bottom row (`shrink-0 h-20 bg-surface`) so the skeleton has the same shell rows; keep the `lg` look identical.

- [ ] **Step 4: Run tests, expect PASS**

Run: `cd apps/web && bun test src/modules/custom-orders src/modules/site-chrome src/modules/contact-channels`
Expected: all pass.

- [ ] **Step 5: Lint and commit**

Run: `cd apps/web && pnpm lint && pnpm check-types` → exit 0.
```bash
git add apps/web/src docs/superpowers
git commit -m "feat(custom-orders): full-screen app shell for the wizard on phones"
```

### Task 2: Wizard layout inside the shell

**Files:**
- Modify: `apps/web/src/modules/custom-orders/wizard.page.client.tsx`
- Modify: `apps/web/src/modules/custom-orders/_mobile-bar.comp.client.tsx`
- Test: `apps/web/src/modules/custom-orders/wizard.page.client.test.tsx`, `_mobile-bar.comp.client.test.tsx`

**Interfaces:**
- Consumes: Task 1's content slot (`flex min-h-0 flex-1 flex-col`).
- Produces: `data-wizard-scroll=""` on the step scroll area; `previousStage(stage)` stays the back target.

- [ ] **Step 1: Write failing tests**

In `wizard.page.client.test.tsx` (render `CustomOrderWizard` as the existing tests do):
- `test("on a phone the step body is the only scroll area")`: markup has an element with `data-wizard-scroll=""` whose class contains `overflow-y-auto`, `overscroll-contain`, `min-h-0`, `flex-1` and `lg:overflow-visible`.
- `test("the step's own button row shows only from lg")`: the element containing «ادامه» inside the step section (not the mobile bar) has class `hidden` and `lg:flex`.
- `test("the first step has no back arrow")`: markup does not contain `aria-label="مرحلهٔ قبل"`.

In `_mobile-bar.comp.client.test.tsx`:
- `test("the bar is the shell's last row, not a floating layer")`: root class contains `shrink-0` and `lg:hidden`, and does not contain `fixed`.

- [ ] **Step 2: Run, expect FAIL**

Run: `cd apps/web && bun test src/modules/custom-orders/wizard.page.client.test.tsx src/modules/custom-orders/_mobile-bar.comp.client.test.tsx`

- [ ] **Step 3: Implement**

- Wizard root: `flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-3 lg:items-start lg:gap-block`.
- Section: add `flex min-h-0 flex-1 flex-col lg:col-span-2 lg:block` (keep `form-open scroll-mt-header min-w-0`).
- Stepper row: `max-lg:site-container flex shrink-0 items-start gap-2 pt-3 lg:pt-0`, holding (below `lg`, stages after `base` only) a `TextButton`/icon button `size-11 lg:hidden` with `AltArrowRight` and `aria-label="مرحلهٔ قبل"` calling `goTo(previousStage(stage))`, then `<div className="min-w-0 flex-1"><CustomOrderStepList … /></div>`.
- Scroll area: `<div ref={scrollRef} data-wizard-scroll="" className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-visible">` wrapping a `max-lg:site-container pb-8 lg:pb-0` div that holds the keyed `step-enter` div (`mt-6 lg:mt-8`).
- `useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [stage]);` placed before the focus effect so a focus reveal wins.
- Step button row: add `hidden lg:flex` (keep the rest).
- `_mobile-bar.comp.client.tsx`: root drops `fixed inset-x-0 bottom-0` and `data-mobile-purchase-bar`, gains `shrink-0`; keep `z-sticky-bar bg-surface shadow-overlay purchase-bar-safe-padding … lg:hidden`. Rewrite the `flat-exception` comment: the bar sits above the scrolling step body, so it keeps the overlay lift and no edge line. Remove the comment lines about the footer reserve. In `globals.css`, drop "custom-orders _mobile-bar" from the `[data-mobile-purchase-bar]` list comment.

- [ ] **Step 4: Run, expect PASS**

Run: `cd apps/web && bun test src/modules/custom-orders` → all pass.

- [ ] **Step 5: Lint and commit**

Run: `cd apps/web && pnpm lint && pnpm check-types` → exit 0.
```bash
git add apps/web/src
git commit -m "feat(custom-orders): the step body scrolls inside the shell, one «ادامه» on a phone"
```

### Task 3: Phone Back button steps back

**Files:**
- Create: `apps/web/src/modules/custom-orders/_stage-history.util.ts`
- Create: `apps/web/src/modules/custom-orders/_stage-history.util.test.ts`
- Create: `apps/web/src/modules/custom-orders/_stage-history.hook.client.ts`
- Modify: `apps/web/src/modules/custom-orders/wizard.page.client.tsx`

**Interfaces:**
- Produces:
  - `stageFromHistoryState(state: unknown): WizardStage | null` — returns `state.customOrderStage` when it is one of `wizardStages`, else `null`.
  - `type HistoryMove = { kind: "none" } | { kind: "push" } | { kind: "go"; delta: number }`
  - `historyMove(previous: WizardStage, next: WizardStage, fromPop: boolean): HistoryMove`
  - `useStageHistory(stage: WizardStage, onPop: (stage: WizardStage) => void): void`
- Consumes: `wizardStages`, `WizardStage` from `_wizard-state.util`.

Rule: history mirrors the stage path. Forward one or more stages → push one entry per call (`push`). Backward not caused by `popstate` → `go` by the negative index difference, and the hook ignores the `popstate` that `history.go` fires. Moves caused by `popstate` → `none`.

- [ ] **Step 1: Write failing tests** (`_stage-history.util.test.ts`)

```ts
test("a forward move pushes an entry", () => {
  assert.deepEqual(historyMove("base", "matrix", false), { kind: "push" });
});
test("an in-app back move rewinds history by the stage distance", () => {
  assert.deepEqual(historyMove("review", "base", false), { delta: -3, kind: "go" });
  assert.deepEqual(historyMove("placements", "matrix", false), { delta: -1, kind: "go" });
});
test("a move caused by the Back button touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "base", true), { kind: "none" });
});
test("no stage change touches nothing", () => {
  assert.deepEqual(historyMove("matrix", "matrix", false), { kind: "none" });
});
test("only a known stage is read back from history", () => {
  assert.equal(stageFromHistoryState({ customOrderStage: "placements" }), "placements");
  assert.equal(stageFromHistoryState({ customOrderStage: "nope" }), null);
  assert.equal(stageFromHistoryState(null), null);
  assert.equal(stageFromHistoryState("review"), null);
});
```

- [ ] **Step 2: Run, expect FAIL**

Run: `cd apps/web && bun test src/modules/custom-orders/_stage-history.util.test.ts`

- [ ] **Step 3: Implement**

- `_stage-history.util.ts`: the two pure functions above (compare indexes in `wizardStages`).
- `_stage-history.hook.client.ts`: on mount `history.replaceState({ ...history.state, customOrderStage: stage }, "")`. Keep `previous`, `fromPop` and `ignorePops` in refs. On each `stage` change, `match(historyMove(previous, stage, fromPop))`: `push` → `history.pushState({ customOrderStage: stage }, "")`; `go` → `ignorePops += 1; history.go(delta)`; `none` → nothing; then reset `fromPop`, set `previous`. A `popstate` listener: if `ignorePops > 0` decrement and return; otherwise read `stageFromHistoryState(event.state)`; when it is a stage, set `fromPop = true` and call `onPop(stage)`. Keep `onPop` in a ref so the listener is attached once. Merge `history.state` on replace (Next.js keeps its own keys there).
- Wizard: `useStageHistory(stage, (next) => { setDirection(...); dispatch({ stage: next, type: "go-to" }); focusAfterRender("heading"); })` — reuse `goTo`.

- [ ] **Step 4: Run, expect PASS**

Run: `cd apps/web && bun test src/modules/custom-orders` → all pass.

- [ ] **Step 5: Lint and commit**

Run: `cd apps/web && pnpm lint && pnpm check-types` → exit 0.
```bash
git add apps/web/src
git commit -m "feat(custom-orders): the Back button moves one wizard step back"
```

### Task 4: Verify in the browser

- [ ] Start `web-dev-server-cms`; at 375×812 open `/custom-order`:
  - banner, header, footer, contact button not rendered (`display: none`); `document.scrollingElement.scrollHeight === innerHeight`;
  - top bar shows title + exit link; one «ادامه» visible (bottom bar);
  - pick a model, fabric, quantity → the step body scrolls inside, the price bar stays;
  - «ادامه» → step 2 opens scrolled to top; back arrow returns to step 1; `history.back()` from step 2 returns to step 1 and stays on `/custom-order`;
  - theme-color meta is `#ffffff`.
- [ ] At 1280×800: page identical to before (header, PageHeader, aside, button row, footer).
- [ ] Repo checks: `pnpm lint`, `pnpm check-types`, `cd apps/web && bun test` → all green.
- [ ] Screenshots of phone steps 1–2 and desktop sent to the owner.
