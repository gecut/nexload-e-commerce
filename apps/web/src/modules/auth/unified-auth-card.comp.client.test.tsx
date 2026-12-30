import assert from "node:assert/strict";
import test from "node:test";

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
