import assert from "node:assert/strict";
import test from "node:test";

import { DEVELOPMENT_SECRET, enforceSecrets, secretSchema } from "./_secret.util";

const strong = "a".repeat(32);

test("an enforced secret accepts 32 characters", () => {
  assert.equal(secretSchema(true).parse(strong), strong);
});
test("an enforced secret rejects 31 characters", () => {
  assert.equal(secretSchema(true).safeParse("a".repeat(31)).success, false);
});
test("an enforced secret rejects an empty and a missing value", () => {
  assert.equal(secretSchema(true).safeParse("").success, false);
  assert.equal(secretSchema(true).safeParse(undefined).success, false);
});
test("an enforced secret rejects the development default", () => {
  assert.equal(secretSchema(true).safeParse(DEVELOPMENT_SECRET.padEnd(32, "x")).success, true);
  assert.equal(secretSchema(true).safeParse(DEVELOPMENT_SECRET).success, false);
});
test("a relaxed secret falls back to the development default", () => {
  assert.equal(secretSchema(false).parse(undefined), DEVELOPMENT_SECRET);
});
test("secrets are enforced in production but not during the Next.js build", () => {
  assert.equal(enforceSecrets({ NODE_ENV: "production" }), true);
  assert.equal(enforceSecrets({ NODE_ENV: "production", NEXT_PHASE: "phase-production-build" }), false);
  assert.equal(enforceSecrets({ NODE_ENV: "development" }), false);
  assert.equal(enforceSecrets({}), false);
});
