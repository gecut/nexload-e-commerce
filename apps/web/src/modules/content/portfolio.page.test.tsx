import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { PortfolioPage } from "./portfolio.page";

test("the portfolio title uses the page title step, like the other content pages", () => {
  const html = renderToStaticMarkup(<PortfolioPage />);
  const title = /<h1 class="([^"]*)"/.exec(html)?.[1] ?? "";

  assert.match(title, /\btype-page-title\b/);
  assert.doesNotMatch(title, /\btype-display\b/);
});
