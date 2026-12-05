import assert from "node:assert/strict";
import test from "node:test";

import { orderPaymentNote } from "./_order-payment-note";

test("a paid order keeps the no-payment-needed note", () => {
  for (const status of [
    "paid",
    "processing",
    "shipped",
    "delivered",
  ] as const) {
    assert.deepEqual(orderPaymentNote(status), {
      paid: true,
      text: "این سفارش نیاز به پرداخت ندارد.",
    });
  }
});

test("a cancelled order says it was cancelled", () => {
  assert.deepEqual(orderPaymentNote("cancelled"), {
    paid: false,
    text: "این سفارش لغو شده است.",
  });
});

test("an unpaid order without the pay action says payment is not possible now", () => {
  assert.deepEqual(orderPaymentNote("pending-payment"), {
    paid: false,
    text: "پرداخت این سفارش در حال حاضر ممکن نیست.",
  });
});

test("an expired order says its payment window has ended", () => {
  assert.deepEqual(orderPaymentNote("expired"), {
    paid: false,
    text: "مهلت پرداخت این سفارش به پایان رسیده است.",
  });
});
