import assert from "node:assert/strict";
import test from "node:test";

import { cmsEnv } from "./env.constants";
import { storefrontPreview } from "./storefront-preview.util";

/** The addresses of a production shop: `WEB_URL` is a name inside the container network, which no browser can open. */
function withStorefront(siteUrl: string, run: () => void): void {
  const original = { siteUrl: cmsEnv.siteUrl, webUrl: cmsEnv.webUrl, };

  Object.assign(cmsEnv, { siteUrl, webUrl: "http://web:3000", });
  try {
    run();
  } finally {
    Object.assign(cmsEnv, original);
  }
}

test("a preview link points at the public storefront, not at the internal WEB_URL", () => {
  withStorefront("https://shop.example.ir", () => {
    assert.equal(storefrontPreview("/shop")({ slug: "red-cap", }), "https://shop.example.ir/shop/red-cap");
    assert.equal(storefrontPreview("/blogs")({ slug: "care-guide", }), "https://shop.example.ir/blogs/care-guide");
    assert.equal(storefrontPreview("")({ slug: "about", }), "https://shop.example.ir/about");
  });
});

test("a document without a slug has no preview link", () => {
  withStorefront("https://shop.example.ir", () => {
    assert.equal(storefrontPreview("/shop")({ slug: null, }), null);
    assert.equal(storefrontPreview("/shop")({ slug: "", }), null);
    assert.equal(storefrontPreview("/shop")({}), null);
  });
});
