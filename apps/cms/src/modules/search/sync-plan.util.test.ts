import type { SearchOutboxEvent } from "@repo/contracts/cms";

import assert from "node:assert/strict";
import test from "node:test";

import { planSearchSync } from "./sync-plan.util";

function sync(productId: number): SearchOutboxEvent {
  return { payload: { productId, }, type: "search.product.sync", };
}

const rebuild: SearchOutboxEvent = { payload: {}, type: "search.catalog.rebuild", };

test("product sync events give their unique ids, sorted", () => {
  assert.deepEqual(planSearchSync([sync(5), sync(5), sync(2)]), { productIds: [2, 5], rebuild: false, });
});

test("any rebuild event gives a rebuild without product ids", () => {
  assert.deepEqual(planSearchSync([sync(5), rebuild, sync(2)]), { productIds: [], rebuild: true, });
});

test("no events give no work", () => {
  assert.deepEqual(planSearchSync([]), { productIds: [], rebuild: false, });
});
