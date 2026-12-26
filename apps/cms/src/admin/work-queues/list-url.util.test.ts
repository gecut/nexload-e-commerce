import assert from "node:assert/strict";
import test from "node:test";

import { listUrl } from "./list-url.util";

test("a filter stands in the address in Payload's short form", () => {
  assert.equal(
    listUrl("orders", { status: { equals: "paid" } }),
    "/admin/collections/orders?where[status][equals]=paid",
  );
});

test("two conditions are joined and a nested key stays as it is", () => {
  assert.equal(
    listUrl("product-variants", { active: { equals: true }, "product.status": { equals: "published" } }),
    "/admin/collections/product-variants?where[active][equals]=true&where[product.status][equals]=published",
  );
  assert.equal(
    listUrl("product-variants", { stockQuantity: { greater_than: 0, less_than_equal: 5 } }),
    "/admin/collections/product-variants?where[stockQuantity][greater_than]=0&where[stockQuantity][less_than_equal]=5",
  );
});

test("a search text is encoded, alone and after a filter", () => {
  const search = `search=${encodeURIComponent("علی &")}`;

  assert.equal(listUrl("customers", undefined, "علی &"), `/admin/collections/customers?${search}`);
  assert.equal(
    listUrl("customers", { status: { equals: "active" } }, "علی &"),
    `/admin/collections/customers?where[status][equals]=active&${search}`,
  );
});

test("without a filter and a search the address has no question mark", () => {
  assert.equal(listUrl("orders"), "/admin/collections/orders");
  assert.equal(listUrl("orders", {}, ""), "/admin/collections/orders");
});
