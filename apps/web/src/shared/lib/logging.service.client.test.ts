import assert from "node:assert/strict";
import test from "node:test";

import { browserFailureKey, shouldReportBrowserFailure } from "./logging.service.client";

test("browserFailureKey joins operation and status, defaulting both", () => {
  assert.equal(browserFailureKey({ operation: "cart.get", status: 0, }), "cart.get:0");
  assert.equal(browserFailureKey({ operation: "cart.get", status: 503, }), "cart.get:503");
  assert.equal(browserFailureKey({}), "unknown:0");
});

test("shouldReportBrowserFailure reports a key at most once per 30 seconds", () => {
  const seen = new Map<string, number>();

  assert.equal(shouldReportBrowserFailure("cart.get:0", 1_000, seen), true);
  assert.equal(shouldReportBrowserFailure("cart.get:0", 20_000, seen), false);
  assert.equal(shouldReportBrowserFailure("cart.get:0", 31_001, seen), true);
  assert.equal(shouldReportBrowserFailure("cart.add:0", 20_000, seen), true);
});
