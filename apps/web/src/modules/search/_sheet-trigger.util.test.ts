import assert from "node:assert/strict";
import test from "node:test";

import {
  idleSheetTrigger,
  nextSheetTrigger,
  type SheetTriggerEvent,
  type SheetTriggerOpen,
} from "./_sheet-trigger.util";

/** Runs the events in order and returns what each one decided. */
function run(events: SheetTriggerEvent[]): (null | SheetTriggerOpen)[] {
  let state = idleSheetTrigger;

  return events.map((event) => {
    const step = nextSheetTrigger(state, event);

    state = step.state;

    return step.open;
  });
}

test("a pointer press then focus opens the sheet and arms the ghost-click guard", () => {
  assert.deepEqual(
    run([
      { onTrigger: true, primary: true, type: "pointer-down" },
      { type: "focus" },
    ]),
    [null, { by: "pointer", guardGhostClick: true }],
  );
});

test("a touch tap opens it: the press lasts until the tap's click, past pointerup", () => {
  // Touch order: pointerdown, pointerup, (compat mousedown) focus, mouseup, click. `pointerup` is
  // not an event here, so the press is still on when the focus arrives.
  assert.deepEqual(
    run([
      { onTrigger: true, primary: true, type: "pointer-down" },
      { type: "focus" },
      { type: "press-end" },
    ]),
    [null, { by: "pointer", guardGhostClick: true }, null],
  );
});

test("Tab focus does not open the sheet", () => {
  assert.deepEqual(run([{ type: "focus" }]), [null]);
});

test("Tab focus then typing opens it, with no ghost-click guard", () => {
  assert.deepEqual(run([{ type: "focus" }, { type: "input" }]), [
    null,
    { by: "keyboard", guardGhostClick: false },
  ]);
});

test("Tab focus then ArrowDown opens it, with no ghost-click guard", () => {
  assert.deepEqual(run([{ type: "focus" }, { type: "arrow-down" }]), [
    null,
    { by: "keyboard", guardGhostClick: false },
  ]);
});

test("a click on the already-focused field opens it, with no ghost-click guard", () => {
  assert.deepEqual(run([{ type: "click" }]), [{ by: "pointer", guardGhostClick: false }]);
});

test("a press that ended (click or cancel) or began elsewhere does not open on a later focus", () => {
  assert.deepEqual(
    run([
      { onTrigger: true, primary: true, type: "pointer-down" },
      { type: "press-end" },
      { type: "focus" },
    ]),
    [null, null, null],
  );
  assert.deepEqual(
    run([
      { onTrigger: false, primary: true, type: "pointer-down" },
      { type: "focus" },
    ]),
    [null, null],
  );
});

test("non-primary press then Tab focus does not open", () => {
  // Right- or middle-click on the focused field: no focus, no click, no pointercancel follows.
  assert.deepEqual(
    run([
      { onTrigger: true, primary: false, type: "pointer-down" },
      { type: "blur" },
      { type: "focus" },
    ]),
    [null, null, null],
  );
  assert.deepEqual(
    run([
      { onTrigger: true, primary: false, type: "pointer-down" },
      { type: "focus" },
    ]),
    [null, null],
  );
});

test("press, blur, Tab focus does not open", () => {
  assert.deepEqual(
    run([
      { onTrigger: true, primary: true, type: "pointer-down" },
      { type: "blur" },
      { type: "focus" },
    ]),
    [null, null, null],
  );
});

test("a key press ends any press, so a later Tab focus does not open", () => {
  assert.deepEqual(
    run([
      { onTrigger: true, primary: true, type: "pointer-down" },
      { type: "key" },
      { type: "focus" },
    ]),
    [null, null, null],
  );
});
