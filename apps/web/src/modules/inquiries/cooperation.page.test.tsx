import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CooperationPage } from "./cooperation.page";

test("the cooperation title uses the page title step, like the other content pages", () => {
  const html = renderToStaticMarkup(<CooperationPage />);
  const title = /<h1 class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(title, /\btype-page-title\b/);
  assert.doesNotMatch(title, /\btype-display\b/);
});
