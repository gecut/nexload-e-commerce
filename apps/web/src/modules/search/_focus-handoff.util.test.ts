import assert from "node:assert/strict";
import test from "node:test";

import { handOffFocus } from "./_focus-handoff.util";

type Direction = "backward" | "forward" | "none";

/** The parts of an `<input>` the handoff reads and writes; `log` records the calls in order. */
function fakeInput(
  value: string,
  selection: [number, number, Direction] = [value.length, value.length, "none"],
) {
  const log: string[] = [];
  const input = {
    focus: () => {
      log.push("focus");
      input.focused = true;
    },
    focused: false,
    log,
    selectionDirection: selection[2] as Direction | null,
    selectionEnd: selection[1] as null | number,
    selectionStart: selection[0] as null | number,
    setSelectionRange: (
      start: number,
      end: number,
      direction: Direction = "none",
    ) => {
      log.push(`select ${start}-${end} ${direction}`);
      input.selectionStart = start;
      input.selectionEnd = end;
      input.selectionDirection = direction;
    },
    value,
  };

  return input;
}

const asElement = (input: ReturnType<typeof fakeInput>) =>
  input as unknown as HTMLElement;

test("handOffFocus copies the value and focuses the target", () => {
  const from = fakeInput("کلاه نقاب", [1, 4, "forward"]);
  const to = fakeInput("");

  handOffFocus(asElement(from), asElement(to));

  assert.equal(to.value, "کلاه نقاب");
  assert.equal(to.focused, true);
  assert.deepEqual(
    [to.selectionStart, to.selectionEnd, to.selectionDirection],
    [1, 4, "forward"],
  );
  // The selection is applied once the target holds the text and has focus, so it is not lost.
  assert.deepEqual(to.log, ["focus", "select 1-4 forward"]);
  assert.equal(from.value, "کلاه نقاب");
});

test("handOffFocus focuses the target even when the source holds no text", () => {
  const from = fakeInput("");
  const to = fakeInput("old");

  handOffFocus(asElement(from), asElement(to));

  assert.equal(to.value, "");
  assert.equal(to.focused, true);
});
