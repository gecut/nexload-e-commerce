import assert from "node:assert/strict";
import test from "node:test";

import { browserApiFailureLevel } from "./_api-failure-level.util";

test("a request that never got a response is a handled warning", () => {
  assert.equal(browserApiFailureLevel(0), "warn");
});

test("a server failure is an unexpected error", () => {
  assert.equal(browserApiFailureLevel(500), "error");
  assert.equal(browserApiFailureLevel(503), "error");
});
