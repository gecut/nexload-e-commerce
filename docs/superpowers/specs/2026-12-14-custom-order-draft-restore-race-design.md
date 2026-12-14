# Custom-order draft: no save before restore — design (short)

## Intent

A visitor's stored custom-order draft must survive a reload. Today it can be wiped: the wizard starts from
`emptyDraft`, a 300 ms debounced effect saves that empty draft, and the restore reads storage inside
`requestAnimationFrame`. In a hidden tab (opened in the background, phone locked during load) the browser
holds `requestAnimationFrame` but still runs `setTimeout`, so the empty draft is saved first and the real
one is lost. A second risk: the restore effect depends on `catalog`, so a new `catalog` object (a future
server refresh) would restore again, revert the last edits and jump the stage.

## Goals

- No draft is written to storage until the restore has run, whether it found a draft or not.
- The restore runs once per mount; a new `catalog` reference does not re-run it.
- The restore does not wait for a frame, so a hidden tab restores too.

## Non-goals

- No change to the storage format, `loadDraft`/`saveDraft`/`clearDraft`, the 300 ms delay or the stage history.
- Files still do not survive a reload (unchanged).

## Anti-goals

- No hydration mismatch and no skeleton-until-mount (rejected approach B).
- A visitor who deliberately empties the form keeps an empty draft after reload (rejected approach C).

## Approaches

- **A — gate saving on a `hydrated` flag (chosen by the owner).** `WizardState` gets `hydrated: boolean`,
  false at start. The restore sets it true whether storage held a draft or not. The save effect returns
  early while `hydrated` is false. A ref guards the restore so it runs once per mount. Small, stays in the
  existing reducer, testable as a pure reducer change.
- **B — read storage in the `useReducer` initializer.** The server has no storage, so the server HTML and
  the first client render differ, or a skeleton must cover the mount and shift the layout. Rejected.
- **C — never save `emptyDraft`.** Smallest patch, but a deliberately cleared form comes back after a
  reload, and it does not fix the `catalog` re-run. Rejected.

## Design (A)

- `_wizard-flow.util.ts`: `WizardState.hydrated: boolean`; `initialWizardState` sets `false`. The
  `restore` action carries the stored draft or `null`: `{ type: "restore"; stored: { draft: WizardDraft;
  filesDropped: boolean } | null }`. With `null` the reducer returns the state unchanged except
  `hydrated: true`; with a draft it behaves as today and also sets `hydrated: true`. Every other action
  leaves `hydrated` as it is.
- `wizard.page.client.tsx`: the save effect skips while `!state.hydrated` (dependencies `[draft, hydrated]`).
  The restore runs in a plain `useEffect` (no `requestAnimationFrame`), guarded by a `useRef` so it runs once
  per mount; it always dispatches `restore`, calling `markRestore()` only when a draft was found.
- Tests: reducer tests for `restore` with `null` (only `hydrated` flips) and with a draft (`hydrated` true,
  existing behaviour kept); `initialWizardState` starts with `hydrated: false`.

## Left to the builder (my calls)

- An edit made in the instant before the restore is still overwritten by the restored draft (unchanged
  behaviour; the window is one effect tick).
- After a restore that found nothing, the first save writes `emptyDraft` once; this replaces a stored draft
  that `loadDraft` rejected as stale, which is correct.
