import assert from "node:assert/strict";
import test from "node:test";

import { changedAddresses, firstAddresses } from "./_addresses.util";

const sitemapOf = (paths: string[]) => paths.map((path) => `<url><loc>https://shop.example${path}</loc></url>`).join("");

test("the pages of the shop come before its products and articles", () => {
  const addresses = firstAddresses(sitemapOf(["/", "/shop", "/shop/hat", "/blogs/care", "/shop/c/hats"]));

  assert.deepEqual(addresses.slice(0, 3), ["/", "/shop", "/shop/c/hats"]);
  assert.ok(addresses.indexOf("/cart") < addresses.indexOf("/shop/hat"));
  assert.ok(addresses.includes("/privacy"));
  assert.ok(addresses.includes("/blogs/care"));
});

test("a large shop warms a limited number of products", () => {
  const addresses = firstAddresses(sitemapOf(Array.from({ length: 900 }, (_, index) => `/shop/p-${index}`)));

  assert.equal(addresses.filter((address) => address.startsWith("/shop/p-")).length, 150);
  assert.ok(addresses.includes("/shop/p-0"));
});

test("a cleared tag names the pages to renew, each once", () => {
  assert.deepEqual(changedAddresses(["product:کلاه", "product-id:4", "product-card:4"]), [`/shop/${encodeURIComponent("کلاه")}`, "/", "/shop"]);
  assert.deepEqual(changedAddresses(["article:care", "articles"]), ["/blogs/care", "/", "/blogs"]);
  assert.deepEqual(changedAddresses(["page:about"]), ["/about"]);
  assert.deepEqual(changedAddresses(["storefront", "product-id:4", "reviews:4", "product-stock"]), []);
});
