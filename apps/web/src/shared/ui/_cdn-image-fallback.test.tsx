import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CdnImageFallback } from "./_cdn-image-fallback";

test("a decorative image's fallback has no role or name, so it does not leak into a containing control's name", () => {
  const html = renderToStaticMarkup(
    <label>
      <CdnImageFallback alt="" fallbackType="generic" retryLabel="تلاش مجدد" />
      کلاه
    </label>,
  );

  assert.doesNotMatch(html, /role="img"/);
  assert.doesNotMatch(html, /aria-label=/);
  assert.match(html, /<span aria-hidden="true"[^>]*>تصویر در دسترس نیست<\/span>/);
});

test("a described image's fallback stays a named img", () => {
  const html = renderToStaticMarkup(
    <CdnImageFallback alt="کلاه بافتنی" fallbackType="product" retryLabel="تلاش مجدد" />,
  );

  assert.match(html, /<div aria-label="کلاه بافتنی"[^>]*role="img"/);
});

test("the retry button stays reachable and named when retry is allowed", () => {
  const html = renderToStaticMarkup(
    <CdnImageFallback alt="" fallbackType="generic" onRetry={() => {}} retryLabel="تلاش مجدد" />,
  );

  assert.match(html, /<button[^>]*type="button"[^>]*>.*<span>تلاش مجدد<\/span><\/button>/);
});
