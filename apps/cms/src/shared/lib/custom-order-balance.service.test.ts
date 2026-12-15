import assert from "node:assert/strict";
import test from "node:test";

import type { Payment } from "../../generated/payload-types";

import { capturedAmount } from "./custom-order-balance.service";

function payment(id: number, purpose: Payment["purpose"], paidAmount: number): Payment {
  return { id, paidAmount, purpose, } as unknown as Payment;
}

const PAYMENTS = [
  payment(1, "deposit", 500_000),
  payment(2, "balance", 0),
  payment(3, "balance", 350_000),
  payment(4, "full", 900_000),
];

void test("capturedAmount sums the paid amount of the payments of one purpose only", () => {
  assert.equal(capturedAmount(PAYMENTS, "deposit"), 500_000);
  assert.equal(capturedAmount(PAYMENTS, "balance"), 350_000);
});

void test("capturedAmount is zero without a payment of that purpose", () => {
  assert.equal(capturedAmount([], "deposit"), 0);
  assert.equal(capturedAmount([payment(1, "deposit", 500_000)], "balance"), 0);
});
