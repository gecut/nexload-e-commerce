import assert from "node:assert/strict";
import test from "node:test";

import { hatsOfBolt } from "./_hats-of-bolt.util";

test("a bolt gives the whole hats that its length covers", () => {
  assert.equal(hatsOfBolt(4000, 25), "۱۶۰ کلاه از هر طاقه");
  assert.equal(hatsOfBolt(4000, 4000), "۱ کلاه از هر طاقه");
  assert.equal(hatsOfBolt(100, 30), "۳ کلاه از هر طاقه");
});

test("a bolt that is too short for one hat says so", () => {
  assert.equal(hatsOfBolt(20, 25), "هیچ؛ این طاقه برای یک کلاه هم کافی نیست.");
});
