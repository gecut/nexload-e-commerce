import assert from "node:assert/strict";
import test from "node:test";

import { assertOutsideTransaction, otpDeliveryOutcome } from "./request-otp.util";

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
