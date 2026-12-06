import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CdnImage } from "./cdn-image.comp.client";

const media = { alt: "کلاه بافتنی", thumbnailUrl: "/media/a.webp", url: "/media/a.webp" };

test("an explicit empty alt keeps the image decorative even when the media has an alt", () => {
  const html = renderToStaticMarkup(
    <CdnImage alt="" fill media={media} sizes="32px" variant="thumbnail" />,
  );

  assert.match(html, /<img[^>]*alt=""/);
});

test("without alt, the media alt names the image", () => {
  const html = renderToStaticMarkup(
    <CdnImage fill media={media} sizes="32px" variant="thumbnail" />,
  );

  assert.match(html, /<img[^>]*alt="کلاه بافتنی"/);
});
