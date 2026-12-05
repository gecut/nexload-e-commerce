import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartEmptyState } from "./cart-empty-state";

test("each popular category link reaches the 44 px control height on a coarse pointer", () => {
  const html = renderToStaticMarkup(<CartEmptyState />);
  const links =
    html.match(/<a [^>]*href="\/shop\?category=[^"]*"[^>]*>/g) ?? [];

  assert.equal(links.length, 4);
  for (const link of links)
    assert.match(link, /class="[^"]*\bmin-h-control-sm\b/);
});
