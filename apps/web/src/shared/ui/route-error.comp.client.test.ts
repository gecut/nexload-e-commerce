import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { RouteError } from "./route-error.comp.client";

const noop = () => undefined;

test("the route error shows the default title, the retry text and a retry button", () => {
  const html = renderToStaticMarkup(createElement(RouteError, { error: new Error("boom"), retry: noop }));

  assert.match(html, /مشکلی پیش آمد/);
  assert.match(html, /صفحه بارگذاری نشد\. دوباره تلاش کنید\./);
  assert.match(html, /<button[^>]*type="button"[^>]*>تلاش دوباره<\/button>/);
  assert.doesNotMatch(html, /boom/);
});

test("the route error uses a given title", () => {
  const html = renderToStaticMarkup(
    createElement(RouteError, { error: new Error("boom"), retry: noop, title: "سفارش‌ها بارگذاری نشد" }),
  );

  assert.match(html, /سفارش‌ها بارگذاری نشد/);
  assert.doesNotMatch(html, /مشکلی پیش آمد/);
});
