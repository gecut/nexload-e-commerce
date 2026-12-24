import type { CustomOrderStatus } from "@repo/schema/custom-orders/custom-order";

import assert from "node:assert/strict";
import test from "node:test";

import { customOrderStatuses } from "@repo/schema/custom-orders/custom-order";

import { workQueues } from "@/admin/work-queues/queues.constants";
import { staffCustomOrderActions } from "@/modules/custom-orders/lifecycle.service";
import { formatToman } from "@/shared/lib/staff-format.util";

import { customOrderNextStep } from "./_next-step.util";

const base = { balanceDue: 1_250_000, isAdmin: false, trackingRequired: false } as const;
const roles = ["admin", "employee"] as const;

/** The table of the copy file, §جمله کار بعدی: سفارش اختصاصی, with 1,250,000 toman left to pay. */
const sentences: Record<CustomOrderStatus, string> = {
  "awaiting-deposit": "منتظر پرداخت بیعانه است. فعلاً کاری لازم نیست.",
  "deposit-paid": "بیعانه پرداخت شده است. بررسی طرح را شروع کنید.",
  "design-review": "فایل‌ها و جدول سایز را ببینید. اگر طرح درست است، تولید را شروع کنید.",
  "in-production": `وقتی تولید تمام شد، آن را ثبت کنید. بعد از آن، مشتری باید ${formatToman(1_250_000)} پرداخت کند.`,
  "awaiting-balance": `منتظر پرداخت ${formatToman(1_250_000)} باقی‌مانده است. بعد از پرداخت، سفارش خودش آماده ارسال می‌شود.`,
  "ready-to-ship": "بسته را بفرستید و ارسال را ثبت کنید.",
  shipped: "وقتی بسته به مشتری رسید، تحویل را ثبت کنید.",
  delivered: "سفارش به دست مشتری رسیده است و کار دیگری ندارد.",
  cancelled: "این سفارش لغو شده است.",
  expired: "مهلت پرداخت تمام شده و سفارش بسته شده است.",
};
const shipWithCode = "بسته را بفرستید، کد رهگیری را بنویسید و ارسال را ثبت کنید.";
const nothingLeftToPay = "وقتی تولید تمام شد، آن را ثبت کنید. بعد از آن، سفارش آماده ارسال می‌شود.";

const amountToo = "لغو و تغییر مبلغ این سفارش فقط با مدیر است.";
const cancelOnly = "برای لغو این سفارش به مدیر بگویید.";

/** What only an admin may do, as an employee reads it. */
const followUps: Partial<Record<CustomOrderStatus, string>> = {
  "awaiting-balance": cancelOnly,
  "awaiting-deposit": cancelOnly,
  "deposit-paid": amountToo,
  "design-review": amountToo,
  "in-production": amountToo,
  "ready-to-ship": cancelOnly,
};

test("every status says its sentence to both roles, with and without a required tracking code", () => {
  for (const status of customOrderStatuses) {
    for (const isAdmin of [true, false]) {
      assert.equal(customOrderNextStep({ ...base, isAdmin, status }).sentence, sentences[status], status);
      assert.equal(
        customOrderNextStep({ ...base, isAdmin, status, trackingRequired: true }).sentence,
        status === "ready-to-ship" ? shipWithCode : sentences[status],
        status,
      );
    }
  }
});

test("in production, nothing left to pay means that shipping follows", () => {
  for (const balanceDue of [0, -1]) {
    const step = customOrderNextStep({ ...base, balanceDue, status: "in-production" });

    assert.equal(step.sentence, nothingLeftToPay);
    assert.equal(step.mainAction, "awaiting-balance");
  }
});

test("the main button is the one forward step that the server offers", () => {
  for (const status of customOrderStatuses) {
    for (const role of roles) {
      const { mainAction } = customOrderNextStep({ ...base, isAdmin: role === "admin", status });

      assert.deepEqual(
        staffCustomOrderActions(status, role).filter((action) => action !== "cancelled"),
        mainAction === null ? [] : [mainAction],
        `${status}, ${role}`,
      );
    }
  }
});

test("an employee reads what only an admin may do, an admin does not", () => {
  for (const status of customOrderStatuses) {
    assert.equal(customOrderNextStep({ ...base, status }).followUp, followUps[status], status);
    assert.equal(customOrderNextStep({ ...base, isAdmin: true, status }).followUp, undefined, status);
  }
});

test("the queues hold each status with a main button for an employee exactly once", () => {
  assert.deepEqual(
    workQueues.flatMap((queue) => (queue.collection === "custom-orders" ? [queue.status] : [])).sort(),
    customOrderStatuses.filter((status) => customOrderNextStep({ ...base, status }).mainAction !== null).sort(),
  );
});
