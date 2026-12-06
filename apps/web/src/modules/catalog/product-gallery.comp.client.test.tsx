import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { ProductGallery } from "./product-gallery.comp.client";

const gallery = [1, 2, 3].map((id) => ({
  alt: `تصویر ${id}`,
  id,
  url: `https://example.test/${id}.jpg`,
})) as unknown as Parameters<typeof ProductGallery>[0]["gallery"];

test("each slide and thumbnail carries the numbered label, and the active thumbnail has aria-current", () => {
  const html = renderToStaticMarkup(
    <ProductGallery gallery={gallery} title="محصول" />,
  );

  for (const label of [
    "نمایش تصویر ۱ از ۳",
    "نمایش تصویر ۲ از ۳",
    "نمایش تصویر ۳ از ۳",
  ]) {
    const matches = html.split(`aria-label="${label}"`).length - 1;

    assert.equal(matches, 2, label);
  }
  assert.equal(html.split('aria-roledescription="اسلاید"').length - 1, 3);
  assert.equal(html.split('role="group"').length - 1, 3);
  assert.equal(html.split('aria-current="true"').length - 1, 1);
  assert.doesNotMatch(html, /aria-pressed/);
  assert.match(html, /aria-label="تصویر بعد"/);
  assert.match(html, /aria-label="تصویر قبل"/);
});
