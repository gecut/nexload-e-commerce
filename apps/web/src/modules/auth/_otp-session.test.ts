import assert from "node:assert/strict";
import test from "node:test";

import { parseOtpSession } from "./_otp-session";

test("accepts the OTP session shape persisted after requesting a login code", () => {
  assert.deepEqual(
    parseOtpSession('{"challengeToken":"challenge","phone":"09123456789"}'),
    { challengeToken: "challenge", phone: "09123456789" },
  );
});

test("rejects malformed or incomplete persisted OTP sessions", () => {
  assert.equal(parseOtpSession(null), null);
  assert.equal(parseOtpSession("not-json"), null);
  assert.equal(parseOtpSession('{"challengeToken":"challenge"}'), null);
  assert.equal(parseOtpSession('{"challengeToken":12,"phone":"09123456789"}'), null);
});
