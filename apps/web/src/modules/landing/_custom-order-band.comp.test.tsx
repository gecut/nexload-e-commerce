import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderBand } from "./_custom-order-band.comp";

test("the custom order band links to the order flow", () => {
  const markup = renderToStaticMarkup(<CustomOrderBand />);
  assert.match(markup, /href="\/custom-order"/);
  assert.match(markup, /شروع سفارش اختصاصی/);
});

test("the custom order band names itself and lists the wizard's three choosing steps", () => {
  const markup = renderToStaticMarkup(<CustomOrderBand />);
  assert.match(markup, /aria-labelledby="custom-order-heading"/);
  assert.equal((markup.match(/<li\b/g) ?? []).length, 3);
});
