import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { BlogEmptyState } from "./_blog-empty-state";

test("a filtered empty result offers a link that clears the filters", () => {
  const html = renderToStaticMarkup(<BlogEmptyState filtered />);
  const link = /<a[^>]*>[^<]*<\/a>/.exec(html)?.[0] ?? "";

  assert.match(link, /href="\/blogs"/);
  assert.match(link, /حذف فیلترها/);
});

test("an unfiltered empty result keeps the no-articles copy and has no link", () => {
  const html = renderToStaticMarkup(<BlogEmptyState filtered={false} />);

  assert.match(html, /مقاله‌ای برای نمایش وجود ندارد/);
  assert.doesNotMatch(html, /<a /);
});
