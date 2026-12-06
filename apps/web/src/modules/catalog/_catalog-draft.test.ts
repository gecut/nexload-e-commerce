import assert from "node:assert/strict";
import test from "node:test";

import { draftPatch, emptyDraft, filterDraft } from "./_catalog-draft";
import { readCatalogState } from "./_catalog-state";

test("price draft only commits prices; resetting it cannot remove category or tags", () => {
  const initial = filterDraft(readCatalogState(new URLSearchParams("category=hats&tag=red&min=10")));
  const cleared = emptyDraft("price", initial);
  assert.deepEqual(draftPatch("price", cleared, initial), { min: null, max: null });
  assert.equal(cleared.category, "hats");
  assert.deepEqual(cleared.tag, ["red"]);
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
