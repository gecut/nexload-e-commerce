import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";
import { renderToStaticMarkup } from "react-dom/server";

import { readableApiError } from "@/shared/lib/client";

import type { OtpSignIn } from "./_otp-sign-in.hook.client";
import type { PasswordSignIn } from "./_password-sign-in.hook.client";

import { OtpForm } from "./_otp-form.comp.client";
import { PasswordForm } from "./_password-form.comp.client";
import { AuthShell } from "./shell.layout";

const SMS_FAILED = "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.";

function otpState(overrides: Partial<OtpSignIn> = {}): OtpSignIn {
  return {
    code: "",
    countdown: 120,
    handleCodeChange: () => undefined,
    handleEditPhone: () => undefined,
    handleRequestOtp: async () => undefined,
    handleResendOtp: async () => undefined,
    handleVerifyOtp: async () => undefined,
    isOtpPending: false,
    otpMessage: null,
    otpStep: "phone",
    phone: "",
    setOtpMessage: () => undefined,
    setPhone: () => undefined,
    ...overrides,
  };
}

function passwordState(
  overrides: Partial<PasswordSignIn> = {},
): PasswordSignIn {
  return {
    handlePasswordLogin: async () => undefined,
    isPasswordPending: false,
    password: "",
    passwordMessage: null,
    passwordPhone: "",
    setPassword: () => undefined,
    setPasswordMessage: () => undefined,
    setPasswordPhone: () => undefined,
    ...overrides,
  };
}

// React Aria renders a pending button with type="button", so find it by its class.
function submitButton(html: string): string {
  return html.match(/<button\b[^>]*button--primary[^>]*>/)?.[0] ?? "";
}

const DISABLED = /\sdisabled(="")?[\s/>]/;

test("the auth card is at most 28rem wide, uses p-block and keeps the title opaque", () => {
  const html = renderToStaticMarkup(
    <AuthShell title="ورود">
      <p>محتوا</p>
    </AuthShell>,
  );

  assert.match(html, /\bmax-w-md\b/);
  assert.match(html, /\bp-block\b/);
  assert.doesNotMatch(html, /\bp-6\b/);
  assert.doesNotMatch(html, /\bopacity-80\b[^"]*">ورود/);
});

test("the phone field shows the Persian placeholder inside a FormField", () => {
  const html = renderToStaticMarkup(<OtpForm otp={otpState()} />);

  assert.match(html, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
  // FormField's required mark is announced as «الزامی».
  assert.match(html, /الزامی/);
});

test("an invalid phone renders a disabled primary submit button", () => {
  const button = submitButton(
    renderToStaticMarkup(<OtpForm otp={otpState({ phone: "0912" })} />),
  );

  assert.match(button, /button--primary/);
  assert.match(button, DISABLED);
});

test("a pending request renders a disabled primary submit button with its label", () => {
  const html = renderToStaticMarkup(
    <OtpForm otp={otpState({ isOtpPending: true, phone: "09123456789" })} />,
  );
  const button = submitButton(html);

  assert.match(button, /button--primary/);
  assert.match(button, DISABLED);
  assert.match(html, /در حال ارسال کد…/);
});

test("a valid phone renders an enabled submit button", () => {
  const button = submitButton(
    renderToStaticMarkup(<OtpForm otp={otpState({ phone: "09123456789" })} />),
  );

  assert.doesNotMatch(button, DISABLED);
});

test("readableApiError returns the SMS_DELIVERY_FAILED contract message", () => {
  assert.equal(
    readableApiError(
      new ORPCError("SMS_DELIVERY_FAILED", { defined: true, message: SMS_FAILED }),
    ),
    SMS_FAILED,
  );
});

test("the OTP form keeps a mounted alert region and shows the SMS failure in it", () => {
  const empty = renderToStaticMarkup(<OtpForm otp={otpState()} />);

  assert.match(empty, /<div role="alert"><\/div>/);

  const html = renderToStaticMarkup(
    <OtpForm otp={otpState({ otpMessage: SMS_FAILED })} />,
  );

  assert.match(html, new RegExp(`<div role="alert">.*${SMS_FAILED}.*</div>`));
});

test("the password form shows its error in a mounted alert region", () => {
  const html = renderToStaticMarkup(
    <PasswordForm
      passwordSignIn={passwordState({ passwordMessage: SMS_FAILED })}
      returnUrl={null}
    />,
  );

  assert.match(html, new RegExp(`<div role="alert">.*${SMS_FAILED}.*</div>`));
  assert.match(html, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
});

test("the forgot-password link reaches the coarse-pointer control height", () => {
  const html = renderToStaticMarkup(
    <PasswordForm passwordSignIn={passwordState()} returnUrl={null} />,
  );
  const link = /<a class="([^"]*)" href="\/auth\/reset-password"/.exec(html)?.[1] ?? "";

  assert.match(link, /\bmin-h-control-sm\b/);
  assert.match(link, /\binline-flex\b/);
});
