import assert from "node:assert/strict";
import test from "node:test";

import { ORPCError } from "@orpc/client";

import type { AnalyticsEvent } from "@/shared/lib/client";

import { type PurchaseOrder, reportPurchase } from "./_purchase-report.service";

const paid: PurchaseOrder = {
  finalAmount: 950_000,
  items: [{ quantity: 2 }, { quantity: 1 }],
  paidAt: "2026-12-27T08:00:00.000Z",
};
const unpaid: PurchaseOrder = { ...paid, paidAt: null };

/** Runs one visit of the result page. Each read takes the next answer; an error is thrown. */
async function visit(answers: (Error | PurchaseOrder)[], { counted = new Set<number>(), leavesAfter = 99 } = {}) {
  const sent: AnalyticsEvent[] = [];
  let pauses = 0;
  let reads = 0;

  await reportPurchase(42, {
    count: (orderId) => {
      if (counted.has(orderId)) return false;
      counted.add(orderId);

      return true;
    },
    isCounted: (orderId) => counted.has(orderId),
    pause: async () => {
      pauses += 1;

      return pauses <= leavesAfter;
    },
    readOrder: async () => {
      const answer = answers[reads] ?? unpaid;
      reads += 1;
      if (answer instanceof Error) throw answer;

      return answer;
    },
    track: (event) => sent.push(event),
  });

  return { counted, reads, sent };
}

const purchase: AnalyticsEvent = { amount: 950_000, itemCount: 3, name: "purchase" };

test("an order the server knows as paid counts once, also after a reload", async () => {
  const first = await visit([paid]);
  const reload = await visit([paid], { counted: first.counted });

  assert.deepEqual(first.sent, [purchase]);
  assert.deepEqual(reload.sent, []);
  assert.equal(reload.reads, 0);
});

test("a pending payment counts when it becomes paid", async () => {
  assert.deepEqual((await visit([unpaid, unpaid, paid])).sent, [purchase]);
});

test("an order that stays unpaid is never counted, whatever the address of the page says", async () => {
  const { counted, reads, sent } = await visit([]);

  assert.deepEqual(sent, []);
  assert.equal(counted.size, 0);
  assert.equal(reads, 4);
});

test("a refusal of the API ends the check; a lost connection tries again", async () => {
  const refused = await visit([new ORPCError("NOT_FOUND"), paid]);
  const offline = await visit([new TypeError("fetch failed"), paid]);

  assert.deepEqual([refused.reads, refused.sent], [1, []]);
  assert.deepEqual(offline.sent, [purchase]);
});

test("leaving the page stops the check", async () => {
  assert.equal((await visit([unpaid, paid], { leavesAfter: 1 })).reads, 1);
});
