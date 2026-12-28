import assert from "node:assert/strict";
import test from "node:test";

import { countPurchase, isPurchaseCounted } from "./_counted-purchases.util";

function memoryStorage() {
  const values = new Map<string, string>();

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    values,
  };
}

test("an order is counted once in this browser", () => {
  const storage = memoryStorage();

  assert.equal(isPurchaseCounted(42, storage), false);
  assert.equal(countPurchase(42, storage), true);
  assert.equal(countPurchase(42, storage), false);
  assert.equal(isPurchaseCounted(42, storage), true);
  assert.equal(countPurchase(43, storage), true);
});

test("the marker holds order ids alone and does not grow without end", () => {
  const storage = memoryStorage();

  for (let id = 1; id <= 80; id += 1) countPurchase(id, storage);
  const [stored] = [...storage.values.values()];

  assert.deepEqual(JSON.parse(stored ?? ""), Array.from({ length: 50 }, (_, index) => 80 - index));
});

test("a broken marker is replaced", () => {
  const storage = memoryStorage();

  storage.setItem("shop:counted-purchases", "{oops");
  assert.equal(countPurchase(42, storage), true);
  assert.equal(isPurchaseCounted(42, storage), true);
});

test("without storage nothing counts: a reload would count the order again", () => {
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };

  assert.equal(countPurchase(42, null), false);
  assert.equal(countPurchase(42, full), false);
});
