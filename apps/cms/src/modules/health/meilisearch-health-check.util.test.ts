import assert from "node:assert/strict";
import test from "node:test";

import { meilisearchHealthChecks } from "./meilisearch-health-check.util";

test("empty URL adds no check", () => {
  assert.deepEqual(meilisearchHealthChecks(""), []);
});

test("URL adds one non-critical readiness and diagnostics check", () => {
  const checks = meilisearchHealthChecks("http://meilisearch:7700");

  assert.equal(checks.length, 1);
  assert.equal(checks[0]?.name, "meilisearch");
  assert.equal(checks[0].critical, false);
  assert.deepEqual(checks[0].scopes, ["readiness", "diagnostics"]);
});
