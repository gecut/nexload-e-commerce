import assert from "node:assert/strict";
import test from "node:test";

import { stockChangeTags } from "./stock.service";

test("a stock change revalidates the catalog, product list and the product id tag", () => {
  assert.deepEqual(stockChangeTags(7), ["catalog", "products", "product-id:7"]);
});
