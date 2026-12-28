import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import {
  cancelOrder,
  correctTrackingCode,
  moveOrder,
  readOrderToPrint,
  rejectRefund,
  settleRefund,
} from "./_operations.adapter";

const { fetch: realFetch } = globalThis;
let sent: { body: unknown; path: string }[] = [];

/** The real client in front of a network that writes down each request and gives no answer. */
beforeEach(() => {
  sent = [];
  Object.assign(globalThis, {
    fetch: async (url: string | URL, init?: RequestInit) => {
      sent.push({ body: JSON.parse(String(init?.body)), path: new URL(url).pathname });
      throw new Error("offline");
    },
    window: { location: { origin: "https://panel.test" } },
  });
});

afterEach(() => {
  Object.assign(globalThis, { fetch: realFetch });
  Reflect.deleteProperty(globalThis, "window");
});

const cases = [
  {
    body: { orderId: 7, status: "processing" },
    call: () => moveOrder({ orderId: 7, status: "processing" }),
    name: "a step without a code sends none",
    path: "/api/commerce/orders/transition",
  },
  {
    body: { orderId: 7, status: "shipped", trackingCode: "1234-AB" },
    call: () => moveOrder({ orderId: 7, status: "shipped", trackingCode: "1234-AB" }),
    name: "a shipping takes its code along",
    path: "/api/commerce/orders/transition",
  },
  {
    body: { orderId: 7, reason: "مشتری پشیمان شد." },
    call: () => cancelOrder({ orderId: 7, reason: "مشتری پشیمان شد." }),
    name: "a cancel gives its reason",
    path: "/api/commerce/orders/cancelByStaff",
  },
  {
    body: { orderId: 7, trackingCode: "1234-AC" },
    call: () => correctTrackingCode({ orderId: 7, trackingCode: "1234-AC" }),
    name: "a correction sends the new code",
    path: "/api/commerce/orders/setTrackingCode",
  },
  {
    body: { refundId: 3, transferReference: "8842", transferredAt: "2026-12-24T08:30:00.000Z" },
    call: () => settleRefund({ refundId: 3, transferReference: "8842", transferredAt: "2026-12-24T08:30:00.000Z" }),
    name: "a settlement sends the reference and the date",
    path: "/api/commerce/payments/settleRefund",
  },
  {
    body: { note: "نقدی گرفت.", refundId: 3 },
    call: () => rejectRefund({ note: "نقدی گرفت.", refundId: 3 }),
    name: "a rejection gives its reason",
    path: "/api/commerce/payments/rejectRefund",
  },
];

for (const { body, call, name, path } of cases) {
  void test(name, async () => {
    await assert.rejects(call());
    assert.deepEqual(sent, [{ body, path }]);
  });
}

void test("a print reads the receipt and the status of this moment, not of the open page", async () => {
  await assert.rejects(readOrderToPrint({ orderId: 7 }));
  assert.deepEqual(sent.map(({ body, path }) => [path, body]).sort(), [
    ["/api/commerce/orders/getStaffReceipt", { orderId: 7 }],
    ["/api/commerce/orders/getStaffView", { orderId: 7 }],
  ]);
});
