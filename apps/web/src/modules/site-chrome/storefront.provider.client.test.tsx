import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useLocale } from "react-aria";
import { renderToStaticMarkup } from "react-dom/server";

import { StorefrontProviders } from "./storefront.provider.client";

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

function LocaleProbe() {
  const { direction, locale } = useLocale();

  return <output>{`${locale} ${direction}`}</output>;
}

test("React Aria widgets in the storefront read the Persian RTL locale", () => {
  const markup = renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <StorefrontProviders>
        <LocaleProbe />
      </StorefrontProviders>
    </AppRouterContext.Provider>,
  );

  assert.ok(markup.includes("<output>fa-IR rtl</output>"));
});
