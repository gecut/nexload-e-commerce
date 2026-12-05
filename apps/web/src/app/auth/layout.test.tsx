import assert from "node:assert/strict";
import test from "node:test";

import { useLocale } from "react-aria";
import { renderToStaticMarkup } from "react-dom/server";

import AuthLayout from "./layout";

function LocaleProbe() {
  const { direction, locale } = useLocale();

  return <output>{`${locale} ${direction}`}</output>;
}

test("React Aria widgets on the auth pages read the Persian RTL locale", () => {
  const markup = renderToStaticMarkup(
    <AuthLayout>
      <LocaleProbe />
    </AuthLayout>,
  );

  assert.ok(markup.includes("<output>fa-IR rtl</output>"));
});
