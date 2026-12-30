import assert from "node:assert/strict";
import test from "node:test";

import { discountStep } from "./discount-step.util";

test("a typed code is applied without the spaces around it", () => {
  assert.deepEqual(discountStep(" OFF10 ", null), { action: "apply", canSubmit: true, code: "OFF10" });
});

test("an empty field without an applied code has nothing to do", () => {
  assert.deepEqual(discountStep("  ", null), { action: "apply", canSubmit: false, code: null });
});

test("an applied code is taken off when the field is empty or still holds it", () => {
  for (const input of ["", "  ", "OFF10", " OFF10 "]) {
    assert.deepEqual(discountStep(input, "OFF10"), { action: "remove", canSubmit: true, code: null }, JSON.stringify(input));
  }
});

test("another code takes the place of the applied one", () => {
  assert.deepEqual(discountStep("OFF20 ", "OFF10"), { action: "change", canSubmit: true, code: "OFF20" });
});
