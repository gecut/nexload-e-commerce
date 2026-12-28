import assert from "node:assert/strict";
import test from "node:test";

import { type PaymentRejectionReason, type PaymentResultOutcome, paymentResultOutcomes } from "@repo/contracts/cms";

import { paymentResultCopy, purchasedOrderId, readPaymentResult } from "./payment-result.util";

const refund = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

test("readPaymentResult keeps a rejected outcome with its reason and order id", () => {
  assert.deepEqual(readPaymentResult({ orderId: "42", outcome: "rejected", reason: "order-expired" }), {
    orderId: "42",
    outcome: "rejected",
    reason: "order-expired",
  });
});

test("readPaymentResult reads the first value of a repeated parameter", () => {
  assert.equal(readPaymentResult({ outcome: ["succeeded", "x"] }).outcome, "succeeded");
});

for (const outcome of paymentResultOutcomes) {
  test(`readPaymentResult keeps the shared outcome ${outcome}`, () => {
    assert.equal(readPaymentResult({ outcome }).outcome, outcome);
  });

  test(`paymentResultCopy covers the shared outcome ${outcome}`, () => {
    const copy = paymentResultCopy({ orderId: null, outcome, reason: null });

    assert.ok(copy.title.length > 0);
    assert.ok(copy.description.length > 0);
  });
}

for (const outcome of ["<script>", "invalid", "", "SUCCEEDED"]) {
  test(`readPaymentResult turns the unknown outcome ${JSON.stringify(outcome)} into error`, () => {
    assert.equal(readPaymentResult({ outcome }).outcome, "error");
  });
}

test("readPaymentResult turns a missing outcome into error", () => {
  assert.equal(readPaymentResult({}).outcome, "error");
});

for (const orderId of ["4/../x", "", "1234567890123", "-1", "1.5"]) {
  test(`readPaymentResult drops the order id ${JSON.stringify(orderId)}`, () => {
    assert.equal(readPaymentResult({ orderId, outcome: "succeeded" }).orderId, null);
  });
}

test("readPaymentResult keeps a twelve digit order id", () => {
  assert.equal(readPaymentResult({ orderId: "123456789012", outcome: "succeeded" }).orderId, "123456789012");
});

test("readPaymentResult drops the reason unless the outcome is rejected", () => {
  assert.equal(readPaymentResult({ outcome: "succeeded", reason: "order-expired" }).reason, null);
});

test("readPaymentResult drops an unknown reason on a rejected outcome", () => {
  assert.equal(readPaymentResult({ outcome: "rejected", reason: "<b>" }).reason, null);
});

test("paymentResultCopy for a rejected expired order names the expiry and the refund", () => {
  assert.deepEqual(
    paymentResultCopy({ orderId: "42", outcome: "rejected", reason: "order-expired" }),
    {
      description: `مهلت پرداخت این سفارش تمام شده بود. ${refund}`,
      title: "پرداخت ثبت نشد",
      tone: "danger",
    },
  );
});

const rejectedCases: [null | PaymentRejectionReason, string][] = [
  ["order-cancelled", "این سفارش لغو شده بود."],
  ["order-already-paid", "این سفارش قبلاً پرداخت شده است."],
  ["amount-mismatch", "مبلغ پرداخت با مبلغ سفارش یکسان نبود."],
  ["session-expired", "نشست پرداخت منقضی شده بود."],
  [null, "نشست پرداخت منقضی شده بود."],
];

for (const [reason, sentence] of rejectedCases) {
  test(`paymentResultCopy for rejected with reason ${String(reason)}`, () => {
    assert.deepEqual(
      paymentResultCopy({ orderId: null, outcome: "rejected", reason }),
      {
        description: `${sentence} ${refund}`,
        title: "پرداخت ثبت نشد",
        tone: "danger",
      },
    );
  });
}

const otherCases: [PaymentResultOutcome, string, string, string][] = [
  ["succeeded", "پرداخت با موفقیت تأیید شد", "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد.", "success"],
  ["cancelled", "پرداخت انجام نشد", "پرداخت لغو شد یا در درگاه کامل نشد. از صفحه سفارش می‌توانید دوباره تلاش کنید.", "danger"],
  ["failed", "پرداخت تأیید نشد", "درگاه پرداخت این تراکنش را تأیید نکرد. از صفحه سفارش می‌توانید دوباره تلاش کنید.", "danger"],
  ["pending", "پرداخت در حال بررسی است", "نتیجه تا چند دقیقه دیگر در صفحه سفارش دیده می‌شود. لطفاً دوباره پرداخت نکنید.", "warning"],
  ["error", "نتیجه پرداخت مشخص نشد", `اگر مبلغی از حساب شما کم شده و سفارش پرداخت‌شده نیست، ${refund}`, "warning"],
];

for (const [outcome, title, description, tone] of otherCases) {
  test(`paymentResultCopy for outcome ${outcome}`, () => {
    assert.deepEqual(
      paymentResultCopy({ orderId: null, outcome, reason: null }),
      { description, title, tone },
    );
  });
}

test("only a paid or pending payment of a shop order may count as a purchase", () => {
  const order = (outcome: string, orderId?: string) =>
    purchasedOrderId(readPaymentResult({ orderId, outcome, target: "order" }));

  assert.equal(order("succeeded", "42"), 42);
  // The shop can book the payment while the customer still reads the page.
  assert.equal(order("pending", "42"), 42);
  for (const outcome of ["cancelled", "failed", "rejected", "error", "invented"]) assert.equal(order(outcome, "42"), null);
  assert.equal(order("succeeded"), null);
  assert.equal(order("succeeded", "0"), null);
});
