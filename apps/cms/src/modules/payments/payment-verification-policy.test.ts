import assert from "node:assert/strict";
import test from "node:test";

import { classifySuccessfulVerification } from "./payment-verification-policy";

const NOW = Date.parse("2026-08-22T10:00:00.000Z");

test("a current pending order may be fulfilled", () => {
  assert.equal(classifySuccessfulVerification({
    paymentDeadline: "2026-08-22T10:01:00.000Z",
    status: "pending-payment",
    stockReleasedAt: null,
  }, NOW), "fulfill");
  assert.equal(classifySuccessfulVerification({
    paymentDeadline: "2026-08-22T10:01:00.000Z",
    status: "pending-payment",
    stockReleasedAt: undefined,
  }, NOW), "fulfill");
});

test("expired, released, or deadline-past orders are late confirmations", () => {
  assert.equal(classifySuccessfulVerification({
    paymentDeadline: "2026-08-22T09:59:00.000Z",
    status: "pending-payment",
    stockReleasedAt: null,
  }, NOW), "late-confirmation");
  assert.equal(classifySuccessfulVerification({
    paymentDeadline: "2026-08-22T10:01:00.000Z",
    status: "expired",
    stockReleasedAt: "2026-08-22T10:00:00.000Z",
  }, NOW), "late-confirmation");
  assert.equal(classifySuccessfulVerification({
    paymentDeadline: "2026-08-22T10:01:00.000Z",
    status: "pending-payment",
    stockReleasedAt: "2026-08-22T09:59:00.000Z",
  }, NOW), "late-confirmation");
});
