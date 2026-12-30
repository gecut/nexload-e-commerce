import assert from "node:assert/strict";
import test from "node:test";

import { CACHE_TAGS, } from "./tags.constants";

const RECEIVER_TAG_PATTERN = /^[\p{L}\p{M}\p{N}_\-.:/]{1,256}$/u;

test("product tag keeps the Persian slug", () => {
  assert.equal(CACHE_TAGS.product("کلاه-نقابدار"), "product:کلاه-نقابدار");
});

test("product id tag prefixes a numeric id", () => {
  assert.equal(CACHE_TAGS.productById(12), "product-id:12");
});

test("global tag prefixes the global slug", () => {
  assert.equal(CACHE_TAGS.global("home-page"), "global:home-page");
});

test("a page, its cards and its reviews have tags of their own", () => {
  assert.deepEqual(
    [CACHE_TAGS.productById(12), CACHE_TAGS.productCard(12), CACHE_TAGS.reviews(12)],
    ["product-id:12", "product-card:12", "reviews:12"],
  );
});

test("every tag the map produces matches the receiver pattern, and no two are the same", () => {
  const produced = Object.values(CACHE_TAGS).map((tag) => (typeof tag === "string" ? tag : tag("کلاه-نقابدار")));

  for (const tag of produced) {
    assert.match(tag, RECEIVER_TAG_PATTERN);
  }
  assert.equal(new Set(produced).size, produced.length);
});
