import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { UnifiedAuthCard } from "./unified-auth-card.comp.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function render(search: string) {
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={new URLSearchParams(search)}>
        <UnifiedAuthCard />
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>,
  );
}

test("the SMS code leads, with the password one quiet switch away", () => {
  const html = render("");

  assert.match(html, /<h1[^>]*>ورود یا ثبت‌نام<\/h1>/);
  assert.match(html, /<button[^>]*>ورود با رمز عبور<\/button>/);
  assert.doesNotMatch(html, /role="tablist"/);
});

test("the stored page holds the form itself, whatever the address asks for", () => {
  const html = render("tab=password");

  assert.match(html, /<input[^>]*inputMode="tel"|<input[^>]*autoComplete="tel[^"]*"/i);
  assert.match(html, /<h1[^>]*>ورود یا ثبت‌نام<\/h1>/);
});

test("the switches between code and password rest while a request is on its way", async () => {
  const waiting = () => new Promise(() => {});
  const byCode = await runLook(<UnifiedAuthCard />, { answers: { "POST /auth/otp/request": waiting } });

  assert.equal(byCode.button("ورود با رمز عبور").disabled, false);
  await byCode.type('input[autocomplete="tel"]', "09121234567");
  await byCode.press("دریافت کد تأیید");
  assert.equal(byCode.button("ورود با رمز عبور").disabled, true);
  await byCode.close();

  const byPassword = await runLook(<UnifiedAuthCard />, { answers: { "POST /auth/password/login": waiting } });

  await byPassword.press("ورود با رمز عبور");
  assert.equal(byPassword.button("ورود با کد پیامکی").disabled, false);
  await byPassword.type('input[autocomplete^="tel"], input[autocomplete="username"]', "09121234567");
  await byPassword.type('input[type="password"]', "long-password");
  await byPassword.press("ورود به حساب");
  assert.equal(byPassword.button("ورود با کد پیامکی").disabled, true);
  await byPassword.close();
});
