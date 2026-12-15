import assert from "node:assert/strict";
import test from "node:test";

import { loginCode, TEST_LOGIN_CODE } from "./request-otp.util";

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
