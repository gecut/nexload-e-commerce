import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { PasswordReset } from "./password-reset-form.feature.client";

import { PasswordResetForm, PasswordResetSteps } from "./password-reset-form.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

test("the back-to-sign-in link reaches the coarse-pointer control height", () => {
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <PasswordResetForm />
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>,
  );
  const link = /<a class="([^"]*)" href="\/auth"/.exec(html)?.[1] ?? "";

  assert.match(link, /\bmin-h-control-sm\b/);
});

/** The step after the code was sent. */
function renderCodeStep(overrides: Partial<PasswordReset> = {}) {
  const reset: PasswordReset = {
    code: "",
    codeError: null,
    editPhone: () => undefined,
    isPending: false,
    notice: { text: "کد تأیید ارسال شد. کد ۶ رقمی و رمز جدید را وارد کنید.", tone: "info" },
    password: "",
    passwordRule: "رمز عبور باید حداقل ۸ کاراکتر باشد.",
    phone: "09121234567",
    resendCode: async () => undefined,
    secondsLeft: 59,
    setCode: () => undefined,
    setPassword: () => undefined,
    setPhone: () => undefined,
    signInHref: "/auth",
    skippedCart: null,
    step: "code",
    submit: async () => undefined,
    ...overrides,
  };

  return renderToStaticMarkup(<PasswordResetSteps reset={reset} />);
}

test("the code step names the number, lets it be edited and counts down to another code", () => {
  const html = renderCodeStep();

  assert.match(html, /09121234567[\s\S]*پیامک شد/);
  assert.match(html, /<button[^>]*>ویرایش شماره<\/button>/);
  assert.match(html, /<label[^>]*for="reset-otp-input"[^>]*>کد ۶ رقمی پیامک‌شده<\/label>/);
  assert.match(html, /۰۰:۵۹/);
  assert.doesNotMatch(html, /ارسال دوباره<\/button>/);
  assert.match(html, /role="status"[^>]*>[\s\S]*کد تأیید ارسال شد/);
});

test("another code is offered when the wait is over", () => {
  assert.match(renderCodeStep({ secondsLeft: 0 }), /کد نرسید؟[\s\S]*ارسال دوباره<\/button>/);
});

test("a refused code is told at the code, before the new password", () => {
  const html = renderCodeStep({ codeError: "کد درست نیست یا زمان آن تمام شده است.", notice: null });

  assert.match(html, /role="alert"[^>]*>[\s\S]*کد درست نیست یا زمان آن تمام شده است\.[\s\S]*رمز عبور جدید/);
  assert.match(html, /<input[^>]*aria-invalid="true"[^>]*id="reset-otp-input"|<input[^>]*id="reset-otp-input"[^>]*aria-invalid="true"/);
});

test("the browser can save the new password for the number, and one button sends the form", () => {
  const html = renderCodeStep();

  assert.match(html, /<input[^>]*autoComplete="username"[^>]*value="09121234567"/i);
  assert.match(html, /<input[^>]*autoComplete="new-password"/i);
  assert.match(html, /<input[^>]*autoComplete="one-time-code"/i);
  assert.equal(html.match(/type="submit"/g)?.length, 1);
});

test("nothing can be pressed while the new password is saved", () => {
  const html = renderCodeStep({ isPending: true, secondsLeft: 0 });

  assert.match(html, /<button[^>]*aria-disabled="true"[^>]*>ویرایش شماره<\/button>/);
  assert.match(html, /<button[^>]*aria-disabled="true"[^>]*>ارسال دوباره<\/button>/);
});

test("the code step leads back to the number and asks for another code after the wait", async () => {
  const page = await runLook(<PasswordResetForm />, {
    answers: { "POST /auth/password/reset/request": { challengeToken: "token-1", expiresAt: "2026-12-30T10:00:00.000Z" } },
  });
  const readClock = Date.now;
  const start = readClock();

  await page.type('input[autocomplete="tel"]', "09121234567");
  await page.press("دریافت کد تأیید");
  await page.press("ویرایش شماره");
  assert.equal(document.querySelector<HTMLInputElement>('input[autocomplete="tel"]')?.value, "09121234567");

  await page.press("دریافت کد تأیید");
  Date.now = () => start + 61_000;
  try {
    // The countdown reads the clock once a second.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 1_100)));
    await page.press("ارسال دوباره");
  } finally {
    Date.now = readClock;
  }
  assert.equal(page.calls.length, 2);
  await page.close();
});
