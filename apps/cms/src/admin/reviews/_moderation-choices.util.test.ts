import assert from "node:assert/strict";
import test from "node:test";

import { moderationChoices } from "./_moderation-choices.util";

test("a waiting review can be approved or rejected", () => {
  assert.deepEqual(moderationChoices("pending"), ["approved", "rejected"]);
});

test("a decided review offers only the other decision", () => {
  assert.deepEqual(moderationChoices("approved"), ["rejected"]);
  assert.deepEqual(moderationChoices("rejected"), ["approved"]);
});

test("a review without a status offers nothing", () => {
  assert.deepEqual(moderationChoices(null), []);
  assert.deepEqual(moderationChoices(undefined), []);
});
