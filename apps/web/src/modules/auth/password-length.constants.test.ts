import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "@repo/contracts/api";

import { passwordLength } from "./password-length.constants";

const accepts = (length: number) => {
  const password = "a".repeat(length);
  const phone = "09121234567";

  return [
    apiContract.auth.loginWithPassword["~orpc"].inputSchema?.safeParse({ password, phone }).success,
    apiContract.auth.resetPassword["~orpc"].inputSchema?.safeParse({ challengeToken: "token", code: "123456", password, phone }).success,
    apiContract.auth.changePassword["~orpc"].inputSchema?.safeParse({ newPassword: password, proof: { code: "123456", kind: "code" } }).success,
    apiContract.auth.changePassword["~orpc"].inputSchema?.safeParse({ newPassword: "new password", proof: { kind: "password", password } }).success,
  ];
};

test("the limits of a password are the ones of the contract, wherever it is asked for", () => {
  assert.deepEqual(passwordLength, { max: 128, min: 8 });
  assert.deepEqual([7, 8, 128, 129].map(accepts), [
    [false, false, false, false],
    [true, true, true, true],
    [true, true, true, true],
    [false, false, false, false],
  ]);
});
