import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { type ProofKind, refusedChange } from "./_change.util";
import { turnAfterRefusal } from "./_phone-change.util";

const turnAfter = (code: string, proofKind: ProofKind) =>
  turnAfterRefusal(
    refusedChange(
      new ORPCError(code, { defined: true, message: code }),
      proofKind,
    ),
    proofKind,
  );

test("a number that is in use goes back to the number and keeps the code in hand", () => {
  assert.deepEqual(turnAfter("PHONE_IN_USE", "code"), {
    keepsIdentityCode: true,
    step: "details",
  });
});

test("a failed message to the new number has used the code up", () => {
  assert.deepEqual(turnAfter("SMS_DELIVERY_FAILED", "code"), {
    keepsIdentityCode: false,
    step: "details",
  });
});

test("a wrong code is typed again at its own step", () => {
  assert.deepEqual(turnAfter("WRONG_PROOF", "code"), {
    keepsIdentityCode: false,
    step: "identity",
  });
});

test("a password proof never leads to the step of the code", () => {
  for (const code of [
    "PHONE_IN_USE",
    "RATE_LIMITED",
    "SMS_DELIVERY_FAILED",
    "WRONG_CODE",
    "WRONG_PROOF",
  ]) {
    assert.notEqual(turnAfter(code, "password").step, "identity", code);
  }
  assert.equal(turnAfter("WRONG_PROOF", "password").step, "details");
});

test("a wrong code to the new number, or a general error, keeps the open step", () => {
  assert.equal(turnAfter("WRONG_CODE", "code").step, null);
  assert.equal(turnAfter("RATE_LIMITED", "code").step, null);
});
