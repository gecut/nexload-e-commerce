import assert from "node:assert/strict";
import test from "node:test";

import { orderStatuses } from "@repo/schema/orders/order";

import { workQueues } from "@/admin/work-queues/queues.constants";
import { type OrderStatus, staffActions } from "@/modules/orders/lifecycle.service";

import { orderNextStep } from "./_next-step.util";

const base = { hasOpenRefund: false, isAdmin: false, trackingRequired: false } as const;
const roles = ["admin", "employee"] as const;

/** The table of the copy file, §جمله کار بعدی: سفارش. */
const sentences: Record<OrderStatus, string> = {
  "pending-payment": "منتظر پرداخت مشتری است. فعلاً کاری لازم نیست.",
  paid: "مبلغ پرداخت شده است. آماده‌سازی را شروع کنید.",
  processing: "بسته را بفرستید و ارسال را ثبت کنید.",
  shipped: "وقتی بسته به مشتری رسید، تحویل را ثبت کنید.",
  delivered: "سفارش به دست مشتری رسیده است و کار دیگری ندارد.",
  cancelled: "این سفارش لغو شده است.",
  expired: "مهلت پرداخت تمام شده و سفارش بسته شده است.",
};
const shipWithCode = "بسته را بفرستید، کد رهگیری را بنویسید و ارسال را ثبت کنید.";

test("every status says its sentence to both roles, with and without a required tracking code", () => {
  for (const status of orderStatuses) {
    for (const isAdmin of [true, false]) {
      assert.equal(orderNextStep({ ...base, isAdmin, status }).sentence, sentences[status], status);
      assert.equal(
        orderNextStep({ ...base, isAdmin, status, trackingRequired: true }).sentence,
        status === "processing" ? shipWithCode : sentences[status],
        status,
      );
    }
  }
});

test("the main button is the one forward step that the server offers", () => {
  for (const status of orderStatuses) {
    for (const role of roles) {
      const { actions } = staffActions({ hasVerifyingAttempt: false, role, shippingProvider: null, status });
      const { mainAction } = orderNextStep({ ...base, isAdmin: role === "admin", status });

      assert.deepEqual(
        actions.filter((action) => action !== "cancel" && action !== "set-tracking-code"),
        mainAction === null ? [] : [mainAction],
        `${status}, ${role}`,
      );
    }
  }
});

test("an employee is sent to the admin for a cancel while an order is paid or processing", () => {
  for (const status of orderStatuses) {
    assert.equal(
      orderNextStep({ ...base, status }).followUp,
      status === "paid" || status === "processing" ? "برای لغو این سفارش به مدیر بگویید." : undefined,
      status,
    );
    assert.equal(orderNextStep({ ...base, isAdmin: true, status }).followUp, undefined, status);
  }
});

test("an open refund stands in the sentence of every status, for an admin only", () => {
  const refund = "پول مشتری باید برگردد. واریز آن را در کارت «بازگشت وجه»، پایین همین صفحه، ثبت کنید.";
  // These two say that nothing is left to do, which is wrong while money waits.
  const shortened: Partial<Record<OrderStatus, string>> = {
    delivered: "سفارش به دست مشتری رسیده است.",
    "pending-payment": "منتظر پرداخت مشتری است.",
  };

  for (const status of orderStatuses) {
    const input = { ...base, hasOpenRefund: true, status };
    const forAdmin = orderNextStep({ ...input, isAdmin: true });

    assert.equal(forAdmin.sentence, `${shortened[status] ?? sentences[status]} ${refund}`, status);
    assert.equal(forAdmin.mainAction, orderNextStep({ ...base, isAdmin: true, status }).mainAction, status);
    assert.equal(orderNextStep(input).sentence, sentences[status], status);
  }
});

test("the queues hold each status with a main button for an employee exactly once", () => {
  assert.deepEqual(
    workQueues.flatMap((queue) => (queue.collection === "orders" ? [queue.status] : [])).sort(),
    orderStatuses.filter((status) => orderNextStep({ ...base, status }).mainAction !== null).sort(),
  );
});
