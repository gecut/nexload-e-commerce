import assert from "node:assert/strict";
import test from "node:test";

import { assertOutsideTransaction, loginCode, otpDeliveryOutcome, TEST_LOGIN_CODE } from "./request-otp.util";

test("a sent login code is sent", () => {
  assert.equal(otpDeliveryOutcome({ kind: "sent", messageId: "1", }, "production"), "sent");
});

test("a skipped login code is skipped outside production", () => {
  assert.equal(otpDeliveryOutcome({ kind: "skipped", reason: "disabled", }, "development"), "skipped");
});

test("a skipped login code fails in production", () => {
  assert.equal(otpDeliveryOutcome({ kind: "skipped", reason: "disabled", }, "production"), "failed");
});

test("a refused, unreachable or uncertain send fails", () => {
  assert.equal(otpDeliveryOutcome({ code: 411, kind: "refused", }, "development"), "failed");
  assert.equal(otpDeliveryOutcome({ kind: "unreachable", }, "development"), "failed");
  assert.equal(otpDeliveryOutcome({ kind: "uncertain", }, "development"), "failed");
});

test("a login code send inside an open transaction is a programmer error", () => {
  assert.throws(() => assertOutsideTransaction({ transactionID: "open", }), { message: "LOGIN_CODE_SEND_INSIDE_TRANSACTION", });
  assert.doesNotThrow(() => assertOutsideTransaction({ transactionID: undefined, }));
});

test("a login code is the random number padded to six digits", () => {
  assert.equal(loginCode(false, () => 42), "000042");
  assert.equal(loginCode(false, () => 987_654), "987654");
});

test("test OTP mode always gives 111111 and never draws a random number", () => {
  assert.equal(TEST_LOGIN_CODE, "111111");
  assert.equal(loginCode(true, () => {
    throw new Error("random drawn in test OTP mode");
  }), "111111");
});
