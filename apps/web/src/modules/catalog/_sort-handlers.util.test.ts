import assert from "node:assert/strict";
import test from "node:test";

import type { CatalogSort } from "./_sort-options.constants";

import { catalogSortHandlers } from "./_sort-handlers.util";

function setup(isDisabled = false) {
  const commits: CatalogSort[] = [];
  const focusMoves: CatalogSort[] = [];
  const handlers = catalogSortHandlers({
    isDisabled,
    onCommit: (sort) => commits.push(sort),
    onFocusChange: (sort) => focusMoves.push(sort),
  });

  return { commits, focusMoves, handlers };
}

function keyEvent(key: string) {
  const event = { defaultPrevented: false, key, preventDefault: () => { event.defaultPrevented = true; } };

  return event;
}

test("a click on an option commits it", () => {
  const { commits, handlers } = setup();

  handlers.optionClick("price-asc");

  assert.deepEqual(commits, ["price-asc"]);
});

test("Enter on the focused option commits it", () => {
  const { commits, handlers } = setup();
  const event = keyEvent("Enter");

  handlers.optionKeyDown("price-desc", event);

  assert.deepEqual(commits, ["price-desc"]);
  assert.equal(event.defaultPrevented, true);
});

test("Space leaves the commit to the click the radio fires for it", () => {
  const { commits, handlers } = setup();

  handlers.optionKeyDown("newest", keyEvent(" "));
  handlers.optionClick("newest");

  assert.deepEqual(commits, ["newest"]);
});

test("an arrow key only moves the focused choice", () => {
  const { commits, focusMoves, handlers } = setup();

  handlers.optionKeyDown("newest", keyEvent("ArrowDown"));
  handlers.groupChange("price-asc");

  assert.deepEqual(commits, []);
  assert.deepEqual(focusMoves, ["price-asc"]);
});

test("a group change to an unknown value moves nothing", () => {
  const { focusMoves, handlers } = setup();

  handlers.groupChange("oldest");

  assert.deepEqual(focusMoves, []);
});

test("a disabled sort commits nothing", () => {
  const { commits, handlers } = setup(true);

  handlers.optionClick("price-asc");
  handlers.optionKeyDown("price-asc", keyEvent("Enter"));

  assert.deepEqual(commits, []);
});
