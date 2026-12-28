import assert from "node:assert/strict";
import test from "node:test";

import { includesLevel, parseSeedLevel, seedRefusal } from "./level";

test("the seed fills the whole demo shop when no level is named", () => {
  assert.equal(parseSeedLevel([]), "demo");
  assert.equal(parseSeedLevel(["--"]), "demo");
});

test("each level is read by its name, also after the separator that pnpm passes on", () => {
  assert.equal(parseSeedLevel(["essential"]), "essential");
  assert.equal(parseSeedLevel(["--", "catalog"]), "catalog");
});

test("a wrong or a second level is refused instead of falling back to the demo shop", () => {
  assert.throws(() => parseSeedLevel(["esential"]), /essential, catalog, demo/u);
  assert.throws(() => parseSeedLevel(["essential", "catalog"]), /one level/u);
});

test("each level includes the ones before it", () => {
  assert.deepEqual(
    [includesLevel("essential", "catalog"), includesLevel("catalog", "essential"), includesLevel("demo", "catalog")],
    [false, true, true],
  );
});

test("production takes the shop's own content and never the demo", () => {
  assert.equal(seedRefusal("essential", "production"), null);
  assert.equal(seedRefusal("catalog", "production"), null);
  assert.match(seedRefusal("demo", "production") ?? "", /never runs in production/u);
  assert.equal(seedRefusal("demo", "development"), null);
  assert.equal(seedRefusal("demo", undefined), null);
});
