import type { CollectionConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { Products } from "@/modules/catalog";
import { cmsEnv } from "@/shared/lib";

import { Articles } from "./article.collection";
import { Pages } from "./page.collection";

function previewOf(collection: CollectionConfig, slug: string): unknown {
  const preview = collection.admin?.preview;

  assert.ok(preview, `${collection.slug} has an admin preview`);

  return preview({ slug, }, {} as never);
}

test("staff preview links open the public storefront, not the internal WEB_URL", () => {
  const original = { siteUrl: cmsEnv.siteUrl, webUrl: cmsEnv.webUrl, };

  Object.assign(cmsEnv, { siteUrl: "https://shop.example.ir", webUrl: "http://web:3000", });
  try {
    assert.equal(previewOf(Products, "red-cap"), "https://shop.example.ir/shop/red-cap");
    assert.equal(previewOf(Articles, "care-guide"), "https://shop.example.ir/blogs/care-guide");
    assert.equal(previewOf(Pages, "about"), "https://shop.example.ir/about");
  } finally {
    Object.assign(cmsEnv, original);
  }
});
