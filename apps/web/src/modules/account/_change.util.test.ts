import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { newPasswordError, newPhoneError, refusedChange } from "./_change.util";

const refusal = (code: string) =>
  new ORPCError(code, { defined: true, message: `پیام ${code}` });

test("the new number must be a mobile number other than the current one, however it is written", () => {
  assert.ok(newPhoneError("0912", "09120000000"));
  assert.ok(newPhoneError("", "09120000000"));
  assert.ok(newPhoneError("09120000000", "+989120000000"));
  assert.equal(newPhoneError("09121111111", "+989120000000"), null);
});

test("a new password keeps the length limits of the contract", () => {
  assert.ok(newPasswordError("1234567"));
  assert.equal(newPasswordError("12345678"), null);
  assert.equal(newPasswordError("a".repeat(128)), null);
  assert.ok(newPasswordError("a".repeat(129)));
});

test("each refusal stands at the field it is about", () => {
  assert.equal(
    refusedChange(refusal("WRONG_PROOF"), "password").place,
    "proof",
  );
  assert.equal(refusedChange(refusal("WRONG_PROOF"), "code").place, "proof");
  assert.equal(refusedChange(refusal("WRONG_CODE"), "code").place, "code");
  assert.equal(refusedChange(refusal("PHONE_IN_USE"), "code").place, "phone");
  assert.equal(refusedChange(refusal("RATE_LIMITED"), "code").place, "form");
  assert.equal(
    refusedChange(new TypeError("Failed to fetch"), "code").place,
    "form",
  );
});

test("a code that was tried too often is good no more, and the customer reads that a new one is needed", () => {
  assert.match(refusedChange(refusal("RATE_LIMITED"), "code").text, /کد تازه/);
  assert.doesNotMatch(refusedChange(refusal("RATE_LIMITED"), "password").text, /کد تازه/);
});

test("a wrong password and a wrong code read differently", () => {
  assert.notEqual(
    refusedChange(refusal("WRONG_PROOF"), "password").text,
    refusedChange(refusal("WRONG_PROOF"), "code").text,
  );
});

test("only an SMS that failed after a code proof uses that code up", () => {
  assert.equal(
    refusedChange(refusal("SMS_DELIVERY_FAILED"), "code").isProofSpent,
    true,
  );
  assert.equal(
    refusedChange(refusal("SMS_DELIVERY_FAILED"), "password").isProofSpent,
    false,
  );
  assert.equal(
    refusedChange(refusal("PHONE_IN_USE"), "code").isProofSpent,
    false,
  );
  assert.equal(
    refusedChange(refusal("RATE_LIMITED"), "code").isProofSpent,
    false,
  );
});
