import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { Breadcrumbs } from "./breadcrumbs.comp";

test("a short crumb link widens its hit area without moving the trail", () => {
  const markup = renderToStaticMarkup(
    <Breadcrumbs items={[{ href: "/", label: "خانه" }, { label: "سبد خرید" }]} />,
  );
  const link = /<a class="([^"]*)" href="\/"/.exec(markup)?.[1] ?? "";

  assert.match(link, /\bbefore:-inset-x-3\b/);
  assert.doesNotMatch(link, /\bmin-w-control-sm\b/);
});
