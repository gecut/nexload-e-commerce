import assert from "node:assert/strict";
import test from "node:test";

import { leavesActiveStatus } from "./session-version.service";

test("an active customer that is disabled or locked leaves active", () => {
  assert.equal(leavesActiveStatus("active", "disabled"), true);
  assert.equal(leavesActiveStatus("active", "locked"), true);
});

test("a status change that does not leave active keeps the sessions", () => {
  assert.equal(leavesActiveStatus("active", "active"), false);
  assert.equal(leavesActiveStatus("disabled", "active"), false);
  assert.equal(leavesActiveStatus("disabled", "locked"), false);
});
