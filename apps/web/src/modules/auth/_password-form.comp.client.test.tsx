import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";
import { renderToStaticMarkup } from "react-dom/server";

import { readableApiError } from "@/shared/lib/client";

import type { OtpSignIn } from "./_otp-sign-in.feature.client";
import type { PasswordSignIn } from "./_password-sign-in.feature.client";

import { OtpForm } from "./_otp-form.comp.client";
import { PasswordForm } from "./_password-form.comp.client";
import { AuthShell } from "./shell.layout";

const SMS_FAILED = "ارسال پیامک ممکن نشد. کمی بعد دوباره تلاش کنید.";

function otpState(overrides: Partial<OtpSignIn> = {}): OtpSignIn {
  return {
    changeCode: () => undefined,
    clearNotice: () => undefined,
    code: "",
    editPhone: () => undefined,
    explanation: "کد تأیید به این شماره پیامک می‌شود.",
    isPending: false,
    notice: null,
    phone: "",
    requestCode: async () => undefined,
    resendCode: async () => undefined,
    secondsLeft: 120,
    setPhone: () => undefined,
    step: "phone",
    verify: async () => undefined,
    ...overrides,
  };
}

function passwordState(
  overrides: Partial<PasswordSignIn> = {},
): PasswordSignIn {
  return {
    clearNotice: () => undefined,
    isPending: false,
    notice: null,
    password: "",
    phone: "",
    resetHref: "/auth/reset-password",
    setPassword: () => undefined,
    setPhone: () => undefined,
    signIn: async () => undefined,
    ...overrides,
  };
}

// React Aria renders a pending button with type="button", so find it by its class.
function submitButton(html: string): string {
  return html.match(/<button\b[^>]*button--primary[^>]*>/)?.[0] ?? "";
}

const DISABLED = /\sdisabled(="")?[\s/>]/;
// Takes no press and keeps the focus.
const PENDING = /aria-disabled="true"/;

test("the auth form sits in one flat two-tone card: the accent brand panel beside the form", () => {
  const html = renderToStaticMarkup(
    <AuthShell heading={{ title: "ورود" }}>
      <p>محتوا</p>
    </AuthShell>,
  );
  const card = /<div class="([^"]*\bform-card\b[^"]*)"/.exec(html)?.[1] ?? "";
  const panel = /<aside class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(card, /\bmax-w-md\b/);
  assert.match(card, /\blg:grid-cols-/);
  assert.match(panel, /\bbg-accent\b/);
  // The form half takes the faint card grey; its fields the full grey, one plane below.
  assert.match(html, /\bbg-surface-secondary\/40\b/);
  assert.match(html, /\[--form-card-field:var\(--surface-secondary\)\]/);
  assert.doesNotMatch(`${card} ${panel}`, /\b(border|shadow)\b/);
  assert.match(html, /<h1[^>]*>ورود<\/h1>/);
});

test("the phone field shows the Persian placeholder inside a FormField", () => {
  const html = renderToStaticMarkup(<OtpForm otp={otpState()} />);

  assert.match(html, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
  // FormField's required mark is announced as «الزامی».
  assert.match(html, /الزامی/);
});

test("the phone field is the tall control, left to right with the numeric keypad", () => {
  const html = renderToStaticMarkup(<OtpForm otp={otpState()} />);
  const input = /<input\b[^>]*placeholder="۰۹۱۲۳۴۵۶۷۸۹"[^>]*>/.exec(html)?.[0] ?? "";

  assert.match(html, /class="[^"]*\binput-group\b[^"]*\bmin-h-control-lg\b/);
  assert.match(input, /dir="ltr"/);
  assert.match(input, /inputMode="numeric"/);
});

test("an invalid phone keeps the primary submit button enabled, so the press explains what is missing", () => {
  const button = submitButton(
    renderToStaticMarkup(<OtpForm otp={otpState({ phone: "0912" })} />),
  );

  assert.match(button, /button--primary/);
  assert.doesNotMatch(button, DISABLED);
});

test("a pending request takes no press, shows its label and keeps the focus on the button", () => {
  const html = renderToStaticMarkup(
    <OtpForm otp={otpState({ isPending: true, phone: "09123456789" })} />,
  );
  const button = submitButton(html);

  assert.match(button, /button--primary/);
  assert.match(button, PENDING);
  assert.doesNotMatch(button, DISABLED);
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
      new ORPCError("SMS_DELIVERY_FAILED", {
        defined: true,
        message: SMS_FAILED,
      }),
    ),
    SMS_FAILED,
  );
});

test("the OTP form keeps a mounted alert region and shows the SMS failure in it", () => {
  const empty = renderToStaticMarkup(<OtpForm otp={otpState()} />);

  assert.match(empty, /<div role="alert"><\/div>/);

  const html = renderToStaticMarkup(
    <OtpForm otp={otpState({ notice: { text: SMS_FAILED, tone: "danger" } })} />,
  );

  assert.match(html, new RegExp(`<div role="alert">.*${SMS_FAILED}.*</div>`));
});

test("the password form shows its error in a mounted alert region", () => {
  const html = renderToStaticMarkup(
    <PasswordForm
      passwordSignIn={passwordState({ notice: { text: SMS_FAILED, tone: "danger" } })}
    />,
  );

  assert.match(html, new RegExp(`<div role="alert">.*${SMS_FAILED}.*</div>`));
  assert.match(html, /placeholder="۰۹۱۲۳۴۵۶۷۸۹"/);
});

test("the forgot-password link reaches the coarse-pointer control height", () => {
  const html = renderToStaticMarkup(
    <PasswordForm passwordSignIn={passwordState()} />,
  );
  const link =
    /<a class="([^"]*)" href="\/auth\/reset-password"/.exec(html)?.[1] ?? "";

  assert.match(link, /\bmin-h-control-sm\b/);
  assert.match(link, /\binline-flex\b/);
});

test("the code step counts down in Persian digits and offers no resend until it ends", () => {
  const html = renderToStaticMarkup(
    <OtpForm
      otp={otpState({
        phone: "09121234567",
        secondsLeft: 119,
        step: "code",
      })}
    />,
  );

  assert.match(html, /ارسال دوباره کد تا/);
  assert.match(html, /۰۱:۵۹/);
  assert.doesNotMatch(html, /ارسال دوباره<\/button>/);
});

test("the code step offers the resend once the countdown ends", () => {
  const html = renderToStaticMarkup(
    <OtpForm
      otp={otpState({ phone: "09121234567", secondsLeft: 0, step: "code" })}
    />,
  );

  assert.match(html, /کد نرسید؟/);
  assert.match(html, /ارسال دوباره/);
});
