import assert from "node:assert/strict";
import test from "node:test";

import { cmsEnv } from "./env.constants";
import { storefrontPreview } from "./storefront-preview.util";

function withWebUrl(webUrl: string, run: () => void): void {
  const original = cmsEnv.webUrl;

  cmsEnv.webUrl = webUrl;
  try {
    run();
  } finally {
    cmsEnv.webUrl = original;
  }
}

test("a preview link points at the storefront URL, not localhost", () => {
  withWebUrl("https://shop.example.ir", () => {
    assert.equal(storefrontPreview("/shop")({ slug: "red-cap", }), "https://shop.example.ir/shop/red-cap");
    assert.equal(storefrontPreview("/blogs")({ slug: "care-guide", }), "https://shop.example.ir/blogs/care-guide");
    assert.equal(storefrontPreview("")({ slug: "about", }), "https://shop.example.ir/about");
  });
});

test("a document without a slug has no preview link", () => {
  withWebUrl("https://shop.example.ir", () => {
    assert.equal(storefrontPreview("/shop")({ slug: null, }), null);
    assert.equal(storefrontPreview("/shop")({ slug: "", }), null);
    assert.equal(storefrontPreview("/shop")({}), null);
  });
});
