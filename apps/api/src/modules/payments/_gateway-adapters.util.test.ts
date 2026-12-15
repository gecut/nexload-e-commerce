import assert from "node:assert/strict";
import test from "node:test";

import { shopPaymentAdapters } from "./_gateway-adapters.util";

test("production talks only to zibal", () => {
  assert.deepEqual(shopPaymentAdapters("production").map(({ descriptor, }) => descriptor.type), ["zibal"]);
});

test("outside production the mock gateway is registered too", () => {
  for (const nodeEnv of ["development", "test"]) {
    assert.deepEqual(shopPaymentAdapters(nodeEnv).map(({ descriptor, }) => descriptor.type), ["zibal", "mock"]);
  }
});
