import assert from "node:assert/strict";
import test from "node:test";

import { refundableAmount } from "./opening.service";
import { paymentStatusAfterRefund } from "./refund.service";

test("the refundable amount is what was paid minus refunded and pending amounts", () => {
  assert.equal(refundableAmount({ paidAmount: 500_000, refundedAmount: 100_000 }, [150_000]), 250_000);
  assert.equal(refundableAmount({ paidAmount: 500_000, refundedAmount: 500_000 }, []), 0);
});

test("the payment status follows the refunded total", () => {
  assert.equal(paymentStatusAfterRefund(500_000, 0), "paid");
  assert.equal(paymentStatusAfterRefund(500_000, 1), "partially-refunded");
  assert.equal(paymentStatusAfterRefund(500_000, 500_000), "refunded");
});
