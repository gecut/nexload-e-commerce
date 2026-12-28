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

test("every tag the map produces matches the receiver pattern", () => {
  const produced = [
    CACHE_TAGS.catalog,
    CACHE_TAGS.products,
    CACHE_TAGS.product("کلاه-نقابدار"),
    CACHE_TAGS.productById(12),
    CACHE_TAGS.productById("12"),
    CACHE_TAGS.brands,
    CACHE_TAGS.categories,
    CACHE_TAGS.category("کلاه-زمستانی"),
    CACHE_TAGS.tags,
    CACHE_TAGS.content,
    CACHE_TAGS.page("درباره-ما"),
    CACHE_TAGS.articles,
    CACHE_TAGS.article("راهنمای-خرید"),
    CACHE_TAGS.faqs,
    CACHE_TAGS.navigation,
    CACHE_TAGS.storeSettings,
    CACHE_TAGS.shippingMethods,
    CACHE_TAGS.global("home-page"),
    CACHE_TAGS.reviews(12),
    CACHE_TAGS.reviews("12"),
  ];

  for (const tag of produced) {
    assert.match(tag, RECEIVER_TAG_PATTERN);
  }
});
