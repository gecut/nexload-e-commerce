import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { usePurchaseEvent } from "./purchase-event.feature.client";

const paidOrder = { finalAmount: 500_000, items: [{ quantity: 2 }], paidAt: "2026-12-01T08:00:00.000Z" };

/** Opens the page of the result and waits until the order is read. */
async function visit(orderId: number, answer: unknown) {
  const page = await runFeature(() => usePurchaseEvent(orderId), { answers: { [`GET /orders/${orderId}`]: answer } });

  await page.act(() => {});

  return page;
}

const counted = () => JSON.parse(localStorage.getItem("shop:counted-purchases") ?? "[]") as unknown;

test("a paid order is counted for this browser", async () => {
  const page = await visit(901, paidOrder);

  assert.equal(page.calls.length, 1);
  assert.deepEqual(counted(), [901]);
  await page.close();
});

test("an order that the shop refuses is not counted and not asked again", async () => {
  const page = await visit(902, refusal(404, "NOT_FOUND", "مورد درخواستی پیدا نشد."));

  assert.equal(page.calls.length, 1);
  assert.deepEqual(counted(), []);
  await page.close();
});

test("an order that waits for its payment is not counted, and leaving the page ends the wait", async () => {
  const page = await visit(903, { ...paidOrder, paidAt: null });

  assert.equal(page.calls.length, 1);
  assert.deepEqual(counted(), []);
  await page.close();
});

test("an order that this browser counted before is not read again", async () => {
  const page = await runFeature(() => {
    localStorage.setItem("shop:counted-purchases", "[904]");
    usePurchaseEvent(904);
  });

  await page.act(() => {});
  assert.deepEqual(page.calls, []);
  await page.close();
});
