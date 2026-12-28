import type { z } from "zod";

import assert from "node:assert/strict";
import test from "node:test";

import { cmsOperations } from "../cms/index";
import { apiContract } from "./api.contract";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const assertType = <T extends true>(value: T): T => value;

const apiRequestOtpInput = apiContract.auth.requestOtp["~orpc"].inputSchema;
const cmsRequestOtp = cmsOperations.auth.requestOtp;
const cmsAuthenticatePassword = cmsOperations.auth.authenticatePassword;

test("api OTP request keeps the phone as the trimmed raw input", () => {
  assert.ok(apiRequestOtpInput);
  assert.deepEqual(apiRequestOtpInput.parse({ phone: " ۰۹۱۲۱۲۳۴۵۶۷ ", }), { phone: "۰۹۱۲۱۲۳۴۵۶۷", });
  assert.deepEqual(apiRequestOtpInput.parse({ phone: "9121234567", }), { phone: "9121234567", });
  assert.equal(apiRequestOtpInput.safeParse({ phone: "   ", }).success, false);
});

test("cms OTP request input keeps the phone as the trimmed raw input", () => {
  assert.deepEqual(
    cmsRequestOtp.input.parse({ phone: "0912-123-4567", purpose: "login", }),
    { phone: "0912-123-4567", purpose: "login", },
  );
});

test("cms OTP request output carries the code to send and drops the phone", () => {
  const output = { challengeToken: "token", expiresAt: "2026-12-03T00:00:00.000Z", send: { code: "123456", }, };

  assert.deepEqual(cmsRequestOtp.output.parse({ ...output, phone: "+989121234567", }), output);
  assert.equal(cmsRequestOtp.output.safeParse({ ...output, send: null, }).success, true);
  assert.equal(cmsRequestOtp.output.safeParse({ ...output, send: { code: "12", }, }).success, false);
});

test("cms canonical phone output accepts only +989XXXXXXXXX unchanged", () => {
  const output = {
    displayName: null,
    profileComplete: true,
    sessionVersion: 1,
    userId: 1,
  };

  assert.equal(cmsAuthenticatePassword.output.parse({ ...output, phone: "+989121234567", }).phone, "+989121234567");
  for (const phone of [
    "09121234567",
    "9121234567",
    "00989121234567",
    "+98 912 123 4567",
    "+۹۸۹۱۲۱۲۳۴۵۶۷",
  ]) {
    assert.equal(cmsAuthenticatePassword.output.safeParse({ ...output, phone, }).success, false, phone);
  }
});

test("phone schema types stay plain strings", () => {
  assertType<Equal<z.input<typeof cmsAuthenticatePassword.output>["phone"], string>>(true);
  assertType<Equal<z.output<typeof cmsAuthenticatePassword.output>["phone"], string>>(true);
  assertType<Equal<z.input<typeof cmsRequestOtp.input>["phone"], string>>(true);
  assertType<Equal<z.output<typeof cmsRequestOtp.input>["phone"], string>>(true);
});

test("every api auth input refuses a phone longer than 32 characters", () => {
  const body = {
    challengeToken: "challenge",
    code: "123456",
    password: "a-long-password",
    proof: { code: "123456", kind: "code", },
  };
  const inputs = [
    apiContract.auth.confirmPhoneChange,
    apiContract.auth.loginWithPassword,
    apiContract.auth.requestOtp,
    apiContract.auth.requestPasswordReset,
    apiContract.auth.requestPhoneChange,
    apiContract.auth.resetPassword,
    apiContract.auth.verifyOtp,
  ].map((procedure) => procedure["~orpc"].inputSchema);

  for (const input of inputs) {
    assert.ok(input);
    assert.equal(input.safeParse({ ...body, phone: "9".repeat(32), }).success, true);
    assert.equal(input.safeParse({ ...body, phone: "9".repeat(33), }).success, false);
  }
});
