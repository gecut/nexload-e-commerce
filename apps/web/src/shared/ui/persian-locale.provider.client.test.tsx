import assert from "node:assert/strict";
import test from "node:test";

import { useLocale } from "react-aria";
import { renderToStaticMarkup } from "react-dom/server";

import { PersianLocaleProvider } from "./persian-locale.provider.client";

function LocaleProbe() {
  const { direction, locale } = useLocale();

  return <output>{`${locale} ${direction}`}</output>;
}

test("React Aria widgets inside the provider read the Persian RTL locale", () => {
  const markup = renderToStaticMarkup(
    <PersianLocaleProvider>
      <LocaleProbe />
    </PersianLocaleProvider>,
  );

  assert.ok(markup.includes("<output>fa-IR rtl</output>"));
});
