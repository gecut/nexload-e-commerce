import assert from "node:assert/strict";
import test from "node:test";

import { sessionVersionAfterChange } from "./session-version";

test("increments the session version when an active customer is disabled or locked", () => {
  assert.equal(
    sessionVersionAfterChange({ sessionVersion: 3, status: "active" }, { status: "disabled" }),
    4,
  );
  assert.equal(
    sessionVersionAfterChange({ sessionVersion: 3, status: "active" }, { status: "locked" }),
    4,
  );
});

test("keeps the session version when the status does not leave active", () => {
  assert.equal(
    sessionVersionAfterChange({ sessionVersion: 3, status: "active" }, { status: "active" }),
    3,
  );
  assert.equal(
    sessionVersionAfterChange({ sessionVersion: 3, status: "disabled" }, { status: "active" }),
    3,
  );
  assert.equal(
    sessionVersionAfterChange({ sessionVersion: 3, status: "disabled" }, { status: "locked" }),
    3,
  );
});
