import assert from "node:assert/strict";
import test from "node:test";

import { missedSessionChange } from "./_session-restore.util";

test("a page that comes back learns who is there now, and the page of a guest stays as it is", () => {
  assert.equal(missedSessionChange({ isMember: true, wasMember: false }), "signed-in");
  assert.equal(missedSessionChange({ isMember: true, wasMember: true }), "signed-in");
  assert.equal(missedSessionChange({ isMember: false, wasMember: true }), "signed-out");
  assert.equal(missedSessionChange({ isMember: false, wasMember: false }), null);
});
