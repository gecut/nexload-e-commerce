import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { PasswordResetForm } from "./password-reset-form.comp.client";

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
