import assert from "node:assert/strict";
import test from "node:test";

import { closedPanel, dismissToField, nextPanel, type PanelEvent, type PanelState } from "./_panel.util";

const run = (events: PanelEvent["type"][], from: PanelState = closedPanel) =>
  events.reduce((panel, type) => nextPanel(panel, { type } as PanelEvent), from);

test("the shortcut opens the panel instantly", () => {
  assert.deepEqual(run(["shortcut"]), { instant: true, open: true, pointerDown: false });
});

test("a keyboard focus (Tab) opens the panel instantly", () => {
  assert.equal(run(["focus"]).instant, true);
});

test("a pointer focus opens the panel with motion", () => {
  const panel = run(["pointer-down", "focus"]);

  assert.equal(panel.open, true);
  assert.equal(panel.instant, false);
});

test("a second press on the focused field does not leave a stale pointer behind", () => {
  // Click the field, click it again to move the caret, click outside, then press `/` or Tab back in.
  const outside = run(["pointer-down", "focus", "pointer-up", "pointer-down", "pointer-click", "pointer-up", "leave"]);

  assert.equal(outside.open, false);
  assert.equal(run(["shortcut"], outside).instant, true);
  assert.equal(run(["focus"], outside).instant, true);
});

test("Esc closes with no motion; leaving closes the way it opened", () => {
  assert.deepEqual(run(["pointer-down", "focus", "dismiss"]), { instant: true, open: false, pointerDown: true });
  assert.equal(run(["pointer-down", "focus", "pointer-up", "leave"]).instant, false);
});

test("typing reopens a closed panel instantly; a click reopens it with motion", () => {
  const dismissed = run(["pointer-down", "focus", "pointer-up", "dismiss"]);

  assert.deepEqual(run(["keyboard"], dismissed), { instant: true, open: true, pointerDown: false });
  assert.deepEqual(run(["pointer-down", "pointer-click"], dismissed), { instant: false, open: true, pointerDown: true });
});

test("an event that changes nothing keeps the same state object", () => {
  const open = run(["shortcut"]);

  assert.equal(nextPanel(open, { type: "focus" }), open);
  assert.equal(nextPanel(open, { type: "pointer-up" }), open);
  assert.equal(nextPanel(closedPanel, { type: "leave" }), closedPanel);
});

test("Esc from inside the panel (a chip, a tile, the clear button) closes it and focus lands on the field", () => {
  const sent: PanelEvent[] = [];
  const send = (event: PanelEvent) => {
    sent.push(event);
  };
  let fieldFocused = false;

  // Focus was in the panel, so moving it to the field fires the field's `focus` event.
  dismissToField(() => {
    fieldFocused = true;
    send({ type: "focus" });
  }, send);

  assert.equal(fieldFocused, true);
  assert.equal(sent.reduce(nextPanel, run(["shortcut"])).open, false);
});

test("Esc in the field itself closes the panel", () => {
  const sent: PanelEvent[] = [];

  dismissToField(() => {}, (event) => {
    sent.push(event);
  });

  assert.equal(sent.reduce(nextPanel, run(["shortcut"])).open, false);
});
