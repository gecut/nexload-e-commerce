import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import { codeRequestRefusal, signInRefusal } from "./_sign-in-refusal.util";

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
    "تعداد تلاش‌ها بیش از حد مجاز است. چند دقیقه صبر کنید و با یک کد تازه دوباره تلاش کنید.",
  );
});

test("a failed connection keeps its own message", () => {
  const text = signInRefusal(new TypeError("Failed to fetch"), "password");

  assert.notEqual(text, signInRefusal(refusal("UNAUTHORIZED"), "password"));
  assert.doesNotMatch(text, /Failed/);
});

test("a code that was asked for too often says how to go on, and any other refusal keeps the message of the API", () => {
  assert.equal(
    codeRequestRefusal(refusal("RATE_LIMITED")),
    "به‌تازگی کد فرستاده‌ایم یا تعداد کدها زیاد شده است. چند دقیقه صبر کنید و دوباره تلاش کنید.",
  );
  assert.equal(codeRequestRefusal(refusal("SMS_DELIVERY_FAILED")), "پیام SMS_DELIVERY_FAILED");
});
