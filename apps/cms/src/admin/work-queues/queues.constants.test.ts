import assert from "node:assert/strict";
import test from "node:test";

import { statusTone } from "@/shared/lib/status-tones.constants";

import configPromise from "../../payload.config";
import { workQueues } from "./queues.constants";

/** Every status that the built config offers for the collection. */
async function statusesOf(slug: string): Promise<string[]> {
  const config = await configPromise;
  const status = config.collections
    .find((collection) => collection.slug === slug)
    ?.flattenedFields.find((field) => field.name === "status");

  assert.ok(status?.type === "select", `${slug} has no status`);

  return status.options.map((option) => (typeof option === "string" ? option : option.value));
}

test("the queues stand in the order of the design", () => {
  assert.deepEqual(workQueues.map((queue) => [`${queue.collection}:${queue.status}`, queue.stage, queue.title]), [
    ["order-refunds:pending", "waiting", "بازگشت وجه در انتظار واریز"],
    ["orders:paid", "waiting", "سفارش تازه"],
    ["orders:processing", "waiting", "سفارش در حال آماده‌سازی"],
    ["custom-orders:deposit-paid", "waiting", "سفارش اختصاصی تازه"],
    ["custom-orders:design-review", "waiting", "طرح در حال بررسی"],
    ["custom-orders:ready-to-ship", "waiting", "سفارش اختصاصی آماده ارسال"],
    ["order-returns:pending", "waiting", "درخواست بازگرداندن کالا"],
    ["order-returns:approved", "waiting", "بازگرداندن کالا در انتظار بستن"],
    ["inquiries:new", "waiting", "پیام تازه"],
    ["reviews:pending", "waiting", "نظر تازه"],
    ["custom-orders:in-production", "ongoing", "سفارش اختصاصی در حال تولید"],
    ["orders:shipped", "ongoing", "سفارش در راه"],
    ["custom-orders:shipped", "ongoing", "سفارش اختصاصی در راه"],
    ["inquiries:in-review", "ongoing", "پیام در حال بررسی"],
  ]);
});

test("only the refunds are for admins alone", () => {
  assert.deepEqual(
    workQueues.filter((queue) => queue.adminOnly).map((queue) => queue.collection),
    ["order-refunds"],
  );
});

test("orange means a waiting queue and nothing else", async () => {
  const collections = [...new Set(workQueues.map((queue) => queue.collection))];

  assert.equal(collections.length, 6);

  for (const collection of collections) {
    const statuses = await statusesOf(collection);
    const waiting = workQueues
      .filter((queue) => queue.collection === collection && queue.stage === "waiting")
      .map((queue) => queue.status as string);

    assert.deepEqual(
      statuses.filter((status) => statusTone(collection, status) === "waiting").sort(),
      waiting.sort(),
      collection,
    );
  }
});

test("a finished status is green, a failed one red and the rest grey", () => {
  assert.equal(statusTone("orders", "delivered"), "success");
  assert.equal(statusTone("payment-refunds", "failed"), "danger");
  assert.equal(statusTone("orders", "cancelled"), "neutral");
  assert.equal(statusTone("payment-invoices", "awaiting-review"), "neutral");
  assert.equal(statusTone("orders", "nonsense"), "neutral");
  assert.equal(statusTone("unknown", "paid"), "neutral");
});
