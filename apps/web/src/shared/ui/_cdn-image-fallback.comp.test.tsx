import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { BRAND_NAME } from "@/shared/lib";

import { CdnImageFallback } from "./_cdn-image-fallback.comp";

test("a decorative image's fallback has no role or name, so it does not leak into a containing control's name", () => {
  const html = renderToStaticMarkup(
    <label>
      <CdnImageFallback alt="" fallbackType="generic" />
      کلاه
    </label>,
  );

  assert.doesNotMatch(html, /role="img"/);
  assert.doesNotMatch(html, /aria-label=/);
  assert.match(html, /<span aria-hidden="true"[^>]*>تصویر در دسترس نیست<\/span>/);
});

test("a described image's fallback stays a named img", () => {
  const html = renderToStaticMarkup(
    <CdnImageFallback alt="کلاه بافتنی" fallbackType="product" />,
  );

  assert.match(html, /<div aria-label="کلاه بافتنی"[^>]*role="img"/);
});

test("a product or an article without a photo shows the brand placeholder built from the logo", () => {
  for (const fallbackType of ["product", "article"] as const) {
    const html = renderToStaticMarkup(<CdnImageFallback alt="" fallbackType={fallbackType} />);

    assert.match(html, /\/brand\/mark-black\.svg/);
    assert.ok(html.includes(BRAND_NAME));
  }
});
