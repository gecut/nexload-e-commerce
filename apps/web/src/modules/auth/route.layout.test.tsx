import assert from "node:assert/strict";
import test from "node:test";

import { useLocale } from "react-aria";
import { renderToStaticMarkup } from "react-dom/server";

import { AuthRouteLayout } from "./route.layout";

function LocaleProbe() {
  const { direction, locale } = useLocale();

  return <output>{`${locale} ${direction}`}</output>;
}

test("React Aria widgets on the auth pages read the Persian RTL locale", () => {
  const markup = renderToStaticMarkup(
    <AuthRouteLayout>
      <LocaleProbe />
    </AuthRouteLayout>,
  );

  assert.ok(markup.includes("<output>fa-IR rtl</output>"));
});
