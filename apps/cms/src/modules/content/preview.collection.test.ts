import type { CollectionConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { cmsEnv } from "../../shared/lib/env.constants";
import { Products } from "../catalog/product.collection";
import { Articles } from "./article.collection";
import { Pages } from "./page.collection";

function previewOf(collection: CollectionConfig, slug: string): unknown {
  const preview = collection.admin?.preview;

  assert.ok(preview, `${collection.slug} has an admin preview`);

  return preview({ slug, }, {} as never);
}

test("staff preview links open the storefront, not localhost", () => {
  const original = cmsEnv.webUrl;

  cmsEnv.webUrl = "https://shop.example.ir";
  try {
    assert.equal(previewOf(Products, "red-cap"), "https://shop.example.ir/shop/red-cap");
    assert.equal(previewOf(Articles, "care-guide"), "https://shop.example.ir/blogs/care-guide");
    assert.equal(previewOf(Pages, "about"), "https://shop.example.ir/about");
  } finally {
    cmsEnv.webUrl = original;
  }
});
