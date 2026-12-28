import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { signInRefusal } from "./_sign-in-refusal.util";

const refusal = (code: string) =>
  new ORPCError(code, { defined: true, message: `پیام ${code}` });

test("a wrong password or code never answers with the general text that asks the visitor to sign in", () => {
  const password = signInRefusal(refusal("UNAUTHORIZED"), "password");
  const code = signInRefusal(refusal("UNAUTHORIZED"), "code");

  assert.match(password, /رمز/);
  assert.match(code, /کد/);
  assert.notEqual(password, code);
});

test("any other refusal keeps the message of the API", () => {
  assert.equal(
    signInRefusal(refusal("RATE_LIMITED"), "code"),
    "پیام RATE_LIMITED",
  );
});

test("a failed connection keeps its own message", () => {
  const text = signInRefusal(new TypeError("Failed to fetch"), "password");

  assert.notEqual(text, signInRefusal(refusal("UNAUTHORIZED"), "password"));
  assert.doesNotMatch(text, /Failed/);
});
