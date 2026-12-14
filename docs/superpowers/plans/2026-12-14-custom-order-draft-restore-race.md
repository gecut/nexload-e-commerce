# Custom-order draft restore race — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The wizard never writes a draft to storage before the stored draft has been restored, and restores once per mount, even in a hidden tab.

**Architecture:** `WizardState` gains `hydrated: boolean`, flipped by the `restore` action, which now carries the stored draft or `null`. The save effect in `CustomOrderWizard` returns early until `hydrated`; the restore runs once per mount in a plain `useEffect` guarded by a ref.

**Tech Stack:** Next.js 16 / React 19 client component, ts-pattern reducer, `bun test` with `node:test` + `node:assert/strict`.

**Spec:** `docs/superpowers/specs/2026-12-14-custom-order-draft-restore-race-design.md`

## Global Constraints

- No change to `loadDraft` / `saveDraft` / `clearDraft`, the storage key or format, `DRAFT_SAVE_DELAY_MS = 300`, or `useStageHistory`.
- Reducer branches stay `match(...).with(...).exhaustive()`; no `switch`, no `console.*`.
- Named exports only; no new files.
- All paths below are under `apps/web/src/modules/custom-orders/`.

## Review Focus

1. Storage holds no draft (first visit): the wizard still saves edits after the restore finds nothing — `hydrated` must flip on `null`. (Task 1 test)
2. A draft action other than `restore` (e.g. `edit`) before the restore must not flip `hydrated`. (Task 1 test)
3. Hidden tab on load: no `requestAnimationFrame` may stand between mount and restore. (Task 2 browser check)
4. A new `catalog` prop reference must not re-run the restore. (Task 2: ref guard, reviewed in diff)
5. React Strict Mode double-mount in dev: the ref guard must not leave the wizard un-hydrated forever (the second effect run must not be the one that bails out without a first run having dispatched). (Task 2 browser check in `pnpm dev`)

---

### Task 1: `hydrated` in the reducer

**Files:**
- Modify: `_wizard-flow.util.ts` (`WizardState`, `WizardAction`, `initialWizardState`, the `restore` branch of `reduceWizard`)
- Test: `wizard.page.client.test.tsx` (it already has `catalog`, `completeDraft` and reducer tests)
- Modify only if types break: any test that builds a `WizardState` literal without spreading `initialWizardState`

**Interfaces:**
- Produces:
  - `WizardState.hydrated: boolean`
  - `WizardAction` member `{ type: "restore"; stored: { draft: WizardDraft; filesDropped: boolean } | null }` (replaces `{ type: "restore"; draft; filesDropped }`)
  - `initialWizardState(draft)` returns `hydrated: false`

- [ ] **Step 1: Write the failing tests** in `wizard.page.client.test.tsx`

```tsx
test("the wizard starts un-hydrated", () => {
  assert.equal(initialWizardState(emptyDraft).hydrated, false);
});

test("a restore that found nothing only marks the wizard hydrated", () => {
  const before = initialWizardState(emptyDraft);
  const after = reduceWizard(catalog, before, { stored: null, type: "restore" });

  assert.deepEqual(after, { ...before, hydrated: true });
});

test("a restore with a stored draft applies it and marks the wizard hydrated", () => {
  const after = reduceWizard(catalog, initialWizardState(emptyDraft), {
    stored: { draft: completeDraft, filesDropped: true },
    type: "restore",
  });

  assert.equal(after.hydrated, true);
  assert.equal(after.filesDropped, true);
  assert.equal(after.draft.modelId, completeDraft.modelId);
});

test("an edit before the restore leaves the wizard un-hydrated", () => {
  const after = reduceWizard(catalog, initialWizardState(emptyDraft), { draft: completeDraft, type: "edit" });

  assert.equal(after.hydrated, false);
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `cd apps/web && bun test src/modules/custom-orders/wizard.page.client.test.tsx`
Expected: FAIL (`hydrated` undefined / type error on `stored`).

- [ ] **Step 3: Implement** the Interfaces above in `_wizard-flow.util.ts`. The `restore` branch: `stored === null` returns `{ ...state, hydrated: true }`; otherwise today's logic plus `hydrated: true`. Use a nested `match(stored)` with `P.nullish` or a plain `if` (single null check, not a union branch).

- [ ] **Step 4: Run tests and types**

Run: `cd apps/web && bun test src/modules/custom-orders && pnpm --filter web check-types`
Expected: new tests PASS. `check-types` fails only at the `dispatch({ ... type: "restore" })` call in `wizard.page.client.tsx` — Task 2 fixes it. If any test literal lacks `hydrated`, add `hydrated: false`.

- [ ] **Step 5: Commit** (with Task 2's call-site fix if you prefer a green tree per commit — then commit after Task 2 Step 1)

```bash
git add apps/web/src/modules/custom-orders/_wizard-flow.util.ts apps/web/src/modules/custom-orders/wizard.page.client.test.tsx
git commit -m "fix(custom-orders): the wizard state knows when the stored draft was restored"
```

### Task 2: gate the save, restore once without a frame

**Files:**
- Modify: `wizard.page.client.tsx` (save effect ~line 79, restore effect ~line 126)

**Interfaces:**
- Consumes: `state.hydrated`, the `restore` action with `stored` (Task 1).

- [ ] **Step 1: Save effect.** Return early while `!state.hydrated`; dependencies `[draft, hydrated]` (destructure `hydrated` from `state` beside `draft, stage`).

- [ ] **Step 2: Restore effect.** Replace the `requestAnimationFrame` body with a direct read in `useEffect`. Guard with `const restoredRef = useRef(false)`: return if `restoredRef.current`, else set it true, `loadDraft(window.localStorage, catalog)`, call `markRestore()` only when the result is non-null, then always `dispatch({ stored: restored && { draft: restored.draft, filesDropped: restored.droppedFiles }, type: "restore" })`. Keep the comment explaining why the restore waits for hydration; update the `requestAnimationFrame` wording. Keep `[catalog, markRestore]` as dependencies (the ref makes re-runs no-ops).

- [ ] **Step 3: Verify**

Run: `cd apps/web && bun test src/modules/custom-orders && cd ../.. && pnpm --filter web check-types && pnpm --filter web lint`
Expected: all PASS, exit 0.

- [ ] **Step 4: Browser check** (dev server via preview, `/custom-order`, 375×812):
  1. Fill step 1, wait >300 ms, reload: the draft comes back at the right stage.
  2. Read `localStorage` for the draft key right after reload, before any edit: it equals the value before reload (no empty overwrite).
  3. Clear storage, reload, edit a field, wait >300 ms: the draft key now exists (Review Focus 1).
  4. In `pnpm dev` (Strict Mode), steps 1–3 still hold (Review Focus 5).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/modules/custom-orders/wizard.page.client.tsx
git commit -m "fix(custom-orders): no draft is saved before the stored one is restored"
```
