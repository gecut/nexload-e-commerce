import assert from "node:assert/strict";
import test from "node:test";

import { interpretZibalVerify } from "./_zibal.adapter";

test("a verified result with an amount is captured", () => {
  assert.deepEqual(
    interpretZibalVerify({ amount: 5_000_000, result: 100, }),
    { amountInRial: 5_000_000, captured: true, }
  );
});

test("the already verified result with an amount is captured", () => {
  assert.deepEqual(
    interpretZibalVerify({ amount: 5_000_000, result: 201, }),
    { amountInRial: 5_000_000, captured: true, }
  );
});

test("a result that is not paid and has no amount is not captured and does not throw", () => {
  assert.deepEqual(
    interpretZibalVerify({ result: 202, }),
    { amountInRial: null, captured: false, }
  );
});

test("a result that is not paid keeps the amount when the gateway sends one", () => {
  assert.deepEqual(
    interpretZibalVerify({ amount: 5_000_000, result: 202, }),
    { amountInRial: 5_000_000, captured: false, }
  );
});

test("a verified result without an amount throws", () => {
  assert.throws(
    () => interpretZibalVerify({ result: 100, }),
    { message: "ZIBAL_CAPTURED_WITHOUT_AMOUNT", }
  );
});

test("the already verified result without an amount throws", () => {
  assert.throws(
    () => interpretZibalVerify({ result: 201, }),
    { message: "ZIBAL_CAPTURED_WITHOUT_AMOUNT", }
  );
});

test("a response without a result throws", () => {
  assert.throws(
    () => interpretZibalVerify({}),
    { message: "Zibal response is missing result.", }
  );
});
