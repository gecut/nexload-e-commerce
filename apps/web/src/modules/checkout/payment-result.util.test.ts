import assert from "node:assert/strict";
import test from "node:test";

import { type PaymentRejectionReason, type PaymentResultOutcome, paymentResultOutcomes } from "@repo/contracts/cms";

import { paymentResultCopy, purchasedOrderId, readPaymentResult } from "./payment-result.util";

const refund = "مبلغ به‌صورت خودکار به حساب شما برمی‌گردد.";

test("readPaymentResult keeps a rejected outcome with its reason and order id", () => {
  assert.deepEqual(readPaymentResult({ orderId: "42", outcome: "rejected", reason: "order-expired" }), {
    outcome: "rejected",
    reason: "order-expired",
    target: { orderId: "42", target: "order" },
  });
});

test("readPaymentResult parses custom-order target with purpose", () => {
  assert.deepEqual(
    readPaymentResult({ customOrderId: "99", outcome: "succeeded", purpose: "deposit", target: "custom-order" }),
    {
      outcome: "succeeded",
      reason: null,
      target: { customOrderId: "99", purpose: "deposit", target: "custom-order" },
    },
  );
  assert.deepEqual(
    readPaymentResult({ customOrderId: "99", outcome: "succeeded", purpose: "balance", target: "custom-order" }),
    {
      outcome: "succeeded",
      reason: null,
      target: { customOrderId: "99", purpose: "balance", target: "custom-order" },
    },
  );
});

test("readPaymentResult keeps the custom-order target without a purpose when the purpose is missing or malformed", () => {
  for (const purpose of [undefined, "", "invalid", "DEPOSIT", "full"]) {
    assert.deepEqual(
      readPaymentResult({ customOrderId: "99", outcome: "succeeded", purpose, target: "custom-order" }),
      {
        outcome: "succeeded",
        reason: null,
        target: { customOrderId: "99", purpose: null, target: "custom-order" },
      },
    );
  }
});

test("paymentResultCopy for a custom order without a purpose names no purpose", () => {
  assert.deepEqual(
    paymentResultCopy(
      { outcome: "succeeded", reason: null, target: { customOrderId: "99", purpose: null, target: "custom-order" } },
      "NXC-00000099",
    ),
    {
      description: "سفارش شما ثبت شده و وضعیت پرداخت آن در حساب کاربری به‌روزرسانی شد.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    },
  );
});

test("readPaymentResult reads the first value of a repeated parameter", () => {
  assert.equal(readPaymentResult({ outcome: ["succeeded", "x"] }).outcome, "succeeded");
});

for (const outcome of paymentResultOutcomes) {
  test(`readPaymentResult keeps the shared outcome ${outcome}`, () => {
    assert.equal(readPaymentResult({ outcome }).outcome, outcome);
  });

  test(`paymentResultCopy covers the shared outcome ${outcome}`, () => {
    const copy = paymentResultCopy({ outcome, reason: null, target: { orderId: null, target: "order" } });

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
    assert.deepEqual(readPaymentResult({ orderId, outcome: "succeeded" }).target, { orderId: null, target: "order" });
  });
}

test("readPaymentResult keeps a twelve digit order id", () => {
  assert.deepEqual(readPaymentResult({ orderId: "123456789012", outcome: "succeeded" }).target, {
    orderId: "123456789012",
    target: "order",
  });
});

test("readPaymentResult drops the reason unless the outcome is rejected", () => {
  assert.equal(readPaymentResult({ outcome: "succeeded", reason: "order-expired" }).reason, null);
});

test("readPaymentResult drops an unknown reason on a rejected outcome", () => {
  assert.equal(readPaymentResult({ outcome: "rejected", reason: "<b>" }).reason, null);
});

test("paymentResultCopy for a rejected expired order names the expiry and the refund", () => {
  assert.deepEqual(
    paymentResultCopy({ outcome: "rejected", reason: "order-expired", target: { orderId: "42", target: "order" } }),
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
      paymentResultCopy({ outcome: "rejected", reason, target: { orderId: null, target: "order" } }),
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
      paymentResultCopy({ outcome, reason: null, target: { orderId: null, target: "order" } }),
      { description, title, tone },
    );
  });
}

test("paymentResultCopy for custom-order uses purpose copy", () => {
  assert.deepEqual(
    paymentResultCopy({
      outcome: "succeeded",
      reason: null,
      target: { customOrderId: "99", purpose: "deposit", target: "custom-order" },
    }),
    {
      description: "بیعانهٔ سفارش پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    },
  );
  assert.deepEqual(
    paymentResultCopy({
      outcome: "succeeded",
      reason: null,
      target: { customOrderId: "99", purpose: "balance", target: "custom-order" },
    }),
    {
      description: "باقی‌ماندهٔ سفارش پرداخت شد؛ سفارش برای ارسال آماده می‌شود.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    },
  );
  assert.deepEqual(
    paymentResultCopy({
      outcome: "failed",
      reason: null,
      target: { customOrderId: "99", purpose: "deposit", target: "custom-order" },
    }),
    {
      description: "پرداخت انجام نشد؛ می‌توانید از صفحهٔ سفارش دوباره پرداخت کنید.",
      title: "پرداخت تأیید نشد",
      tone: "danger",
    },
  );
  assert.deepEqual(
    paymentResultCopy(
      {
        outcome: "succeeded",
        reason: null,
        target: { customOrderId: "99", purpose: "deposit", target: "custom-order" },
      },
      "NXC-00000099",
    ),
    {
      description: "بیعانهٔ سفارش NXC-00000099 پرداخت شد؛ تولید پس از بررسی طرح آغاز می‌شود.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    },
  );
  assert.deepEqual(
    paymentResultCopy(
      {
        outcome: "succeeded",
        reason: null,
        target: { customOrderId: "99", purpose: "balance", target: "custom-order" },
      },
      "NXC-00000099",
    ),
    {
      description: "باقی‌ماندهٔ سفارش NXC-00000099 پرداخت شد؛ سفارش برای ارسال آماده می‌شود.",
      title: "پرداخت با موفقیت تأیید شد",
      tone: "success",
    },
  );
});

test("only a paid or pending payment of a shop order may count as a purchase", () => {
  const order = (outcome: string, orderId?: string) =>
    purchasedOrderId(readPaymentResult({ orderId, outcome, target: "order" }));

  assert.equal(order("succeeded", "42"), 42);
  // The shop can book the payment while the customer still reads the page.
  assert.equal(order("pending", "42"), 42);
  for (const outcome of ["cancelled", "failed", "rejected", "error", "invented"]) assert.equal(order(outcome, "42"), null);
  assert.equal(order("succeeded"), null);
  assert.equal(order("succeeded", "0"), null);
  assert.equal(
    purchasedOrderId(readPaymentResult({ customOrderId: "42", outcome: "succeeded", purpose: "balance", target: "custom-order" })),
    null,
  );
});
