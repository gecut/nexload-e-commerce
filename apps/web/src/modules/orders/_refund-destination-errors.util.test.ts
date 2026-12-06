import assert from "node:assert/strict";
import test from "node:test";

import { refundDestinationInputSchema } from "@repo/contracts/refund-destination";

import { refundDestinationFieldErrors } from "./_refund-destination-errors.util";

function errorsFor(input: Record<string, string>) {
  const parsed = refundDestinationInputSchema.safeParse(input);

  assert.ok(!parsed.success);

  return refundDestinationFieldErrors(parsed.error.issues);
}

test("a holder name shorter than the contract minimum gets the Persian minimum message", () => {
  assert.deepEqual(errorsFor({ cardNumber: "6037997500000006", holderName: " " }), {
    holderName: "نام صاحب حساب را وارد کنید (حداقل ۲ نویسه).",
  });
});

test("a holder name longer than the contract maximum gets the Persian maximum message", () => {
  assert.deepEqual(errorsFor({ cardNumber: "6037997500000006", holderName: "ن".repeat(121) }), {
    holderName: "نام صاحب حساب حداکثر ۱۲۰ نویسه است.",
  });
});

test("a missing account value keeps the contract's message on the value field", () => {
  assert.deepEqual(errorsFor({ holderName: "مریم رضایی" }), {
    value: "یکی از شماره شبا یا شماره کارت را وارد کنید.",
  });
});
