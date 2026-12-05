import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CustomOrderDemo } from "./custom-order-demo";

const markup = renderToStaticMarkup(<CustomOrderDemo />);

test("the demo says at the top that nothing is ordered or paid", () => {
  assert.ok(
    markup.includes(
      "این صفحه پیش‌نمایش سفارش اختصاصی است. سفارش و پرداختی ثبت نمی‌شود.",
    ),
  );
});

test("the demo message is not an extra live region", () => {
  assert.doesNotMatch(markup, /role="status"/);
});

test("the template descriptions use the caption size, not the browser's smaller small", () => {
  assert.doesNotMatch(markup, /<small class="text-muted">/);
  assert.match(markup, /<small class="text-muted type-caption">/);
});
