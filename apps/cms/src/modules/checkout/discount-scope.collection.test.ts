import assert from "node:assert/strict";
import test from "node:test";

import { Discounts } from "./discount.collection";

test("discount collection exposes staff-owned scope with inactive default", () => {
  const fields = Discounts.fields.filter((field) => "name" in field);
  const scope = fields.find((field) => "name" in field && field.name === "scope");
  const active = fields.find((field) => "name" in field && field.name === "active");

  assert.ok(scope && "type" in scope && scope.type === "select");
  assert.equal(scope.defaultValue, "all");
  assert.ok(active && "type" in active && active.type === "checkbox");
  assert.equal(active.defaultValue, false);
});
