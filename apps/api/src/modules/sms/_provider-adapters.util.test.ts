import assert from "node:assert/strict";
import test from "node:test";

import { shopSmsAdapters } from "./_provider-adapters.util";

test("production sends only through kavenegar", () => {
  assert.deepEqual(shopSmsAdapters("production").map(({ descriptor, }) => descriptor.type), ["kavenegar"]);
});

test("outside production the mock provider is registered too", () => {
  for (const nodeEnv of ["development", "test"]) {
    assert.deepEqual(shopSmsAdapters(nodeEnv).map(({ descriptor, }) => descriptor.type), ["kavenegar", "mock"]);
  }
});
