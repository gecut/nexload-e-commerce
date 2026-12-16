import assert from "node:assert/strict";
import test from "node:test";

import { meilisearchHealthChecks } from "./meilisearch-health-check.util";

test("empty URL adds no check", () => {
  assert.deepEqual(meilisearchHealthChecks("", "key"), []);
});

test("empty API key adds no check: search counts as not configured", () => {
  assert.deepEqual(meilisearchHealthChecks("http://meilisearch:7700", ""), []);
});

test("URL and API key add one non-critical readiness and diagnostics check", () => {
  const checks = meilisearchHealthChecks("http://meilisearch:7700", "key");

  assert.equal(checks.length, 1);
  assert.equal(checks[0]?.name, "meilisearch");
  assert.equal(checks[0].critical, false);
  assert.deepEqual(checks[0].scopes, ["readiness", "diagnostics"]);
});
