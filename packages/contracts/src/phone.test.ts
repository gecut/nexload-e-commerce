import type { z } from "zod";

import assert from "node:assert/strict";
import test from "node:test";

import { apiContract } from "./api/index";
import { cmsOperations } from "./cms/index";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const assertType = <T extends true>(value: T): T => value;

const apiRequestOtpInput = apiContract.auth.requestOtp["~orpc"].inputSchema;
const cmsRequestOtp = cmsOperations.auth.requestOtp;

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

test("cms canonical phone output accepts only +989XXXXXXXXX unchanged", () => {
  const output = { challengeToken: "token", deliveryCode: "123456", expiresAt: "2026-12-03T00:00:00.000Z", };

  assert.equal(cmsRequestOtp.output.parse({ ...output, phone: "+989121234567", }).phone, "+989121234567");
  for (const phone of [
    "09121234567",
    "9121234567",
    "00989121234567",
    "+98 912 123 4567",
    "+۹۸۹۱۲۱۲۳۴۵۶۷",
  ]) {
    assert.equal(cmsRequestOtp.output.safeParse({ ...output, phone, }).success, false, phone);
  }
});

test("phone schema types stay plain strings", () => {
  assertType<Equal<z.input<typeof cmsRequestOtp.output>["phone"], string>>(true);
  assertType<Equal<z.output<typeof cmsRequestOtp.output>["phone"], string>>(true);
  assertType<Equal<z.input<typeof cmsRequestOtp.input>["phone"], string>>(true);
  assertType<Equal<z.output<typeof cmsRequestOtp.input>["phone"], string>>(true);
});
