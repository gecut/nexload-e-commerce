import assert from "node:assert/strict";
import test from "node:test";

import { paymentResultOutcomes, paymentResultOutcomeSchema } from "./result.schema";

test("the payment result outcomes are the values the API redirect emits", () => {
  assert.deepEqual([...paymentResultOutcomes].sort(), ["cancelled", "error", "failed", "pending", "rejected", "succeeded"]);
});

for (const outcome of paymentResultOutcomes) {
  test(`the payment result outcome schema accepts ${outcome}`, () => {
    assert.equal(paymentResultOutcomeSchema.safeParse(outcome).success, true);
  });
}

for (const outcome of ["invalid", "", "SUCCEEDED", "<script>"]) {
  test(`the payment result outcome schema rejects ${JSON.stringify(outcome)}`, () => {
    assert.equal(paymentResultOutcomeSchema.safeParse(outcome).success, false);
  });
}
