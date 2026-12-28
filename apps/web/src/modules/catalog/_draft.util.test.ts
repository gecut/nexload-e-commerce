import assert from "node:assert/strict";
import test from "node:test";

import { draftPatch, emptyDraft, filterDraft } from "./_draft.util";
import { readCatalogState } from "./_state.util";

test("price draft only commits prices; resetting it cannot remove category or tags", () => {
  const initial = filterDraft(readCatalogState(new URLSearchParams("category=hats&tag=red&min=10")));
  const cleared = emptyDraft("price", initial);
  assert.deepEqual(draftPatch("price", cleared, initial), { min: null, max: null });
  assert.equal(cleared.category, "hats");
  assert.deepEqual(cleared.tag, ["red"]);
});
test("the sheet commits brands, stock and sale with the rest, and clears all of them", () => {
  const initial = filterDraft(readCatalogState(new URLSearchParams("brand=b&inStock=1&onSale=1&min=10")));
  assert.deepEqual(draftPatch("all", { ...initial, brand: ["b", "c"] }, initial), {
    brand: ["b", "c"], inStock: true, max: null, min: 10, onSale: true, tag: [],
  });
  assert.deepEqual(emptyDraft("all", initial), filterDraft(readCatalogState(new URLSearchParams())));
});
test("draft clones tags and reopening starts from the committed state", () => {
  const applied = readCatalogState(new URLSearchParams("tag=red&min=0"));
  const draft = filterDraft(applied);
  draft.tag.push("new");
  draft.min = 100;
  assert.deepEqual(filterDraft(applied).tag, ["red"]);
  assert.equal(filterDraft(applied).min, 0);
});
test("desktop apply does not change category route unless category changed", () => {
  const initial = filterDraft(readCatalogState(new URLSearchParams("category=hats")));
  assert.equal("category" in draftPatch("all", { ...initial, min: 10 }, initial), false);
  assert.equal(draftPatch("all", { ...initial, category: null }, initial).category, null);
});
