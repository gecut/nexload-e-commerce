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

const slugOf = (id: string) => (id === "4" ? "کلاه" : undefined);

test("a cleared tag names the pages to renew, each once", () => {
  const product = `/shop/${encodeURIComponent("کلاه")}`;

  assert.deepEqual(changedAddresses(["product:کلاه", "product-id:4", "product-card:4"], slugOf), [product, "/", "/shop"]);
  assert.deepEqual(changedAddresses(["article:care", "articles"], slugOf), ["/blogs/care", "/", "/blogs"]);
  assert.deepEqual(changedAddresses(["page:about"], slugOf), ["/about"]);
});

test("a price or a sale names the product only by its id, and its page is renewed all the same", () => {
  assert.deepEqual(changedAddresses(["product-id:4", "product-prices"], slugOf), [`/shop/${encodeURIComponent("کلاه")}`]);
  assert.deepEqual(changedAddresses(["product-id:5", "reviews:5", "product-stock"], slugOf), []);
});

test("a change of the whole shop renews its front pages", () => {
  assert.deepEqual(changedAddresses(["storefront"], slugOf), ["/", "/shop"]);
});
