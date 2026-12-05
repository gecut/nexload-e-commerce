import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CartLoadError } from "./_cart-load-error";

test("the load error is a danger alert with a retry button", () => {
  const html = renderToStaticMarkup(<CartLoadError onRetry={() => {}} />);

  assert.match(html, /role="alert"/);
  assert.match(html, /سبد خرید بارگذاری نشد\./);
  assert.match(html, /<button[^>]*>[^<]*تلاش دوباره/);
});
