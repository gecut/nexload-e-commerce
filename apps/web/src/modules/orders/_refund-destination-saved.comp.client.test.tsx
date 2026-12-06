import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { RefundDestinationSaved } from "./_refund-destination-saved.comp.client";

test("the saved message is a named group that can take focus programmatically", () => {
  const html = renderToStaticMarkup(<RefundDestinationSaved />);

  assert.match(html, /^<div[^>]*role="group"[^>]*tabindex="-1"/);
});

test("the saved group is named by the message title, not a second label", () => {
  const html = renderToStaticMarkup(<RefundDestinationSaved />);
  const labelledBy = /^<div [^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1];

  assert.ok(labelledBy);
  assert.doesNotMatch(html, /^<div [^>]*aria-label=/);
  assert.match(html, new RegExp(`id="${labelledBy}"[^>]*>اطلاعات حساب ثبت شد<`));
});

test("the saved group keeps the focus ring when it takes focus", () => {
  const html = renderToStaticMarkup(<RefundDestinationSaved />);

  assert.doesNotMatch(html, /^<div [^>]*outline-none/);
});
