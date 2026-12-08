import assert from "node:assert/strict";
import test from "node:test";

import {
  customerCustomOrderAction,
  type CustomOrderStatus,
  customOrderStatusLabels,
  customOrderStatusTone,
  type CustomOrderStatusTone,
} from "./status.util";

const expectedRows: [CustomOrderStatus, string, CustomOrderStatusTone][] = [
  ["awaiting-deposit", "در انتظار پرداخت بیعانه", "warning"],
  ["deposit-paid", "بیعانه پرداخت شد", "success"],
  ["design-review", "بررسی طرح", "neutral"],
  ["in-production", "در حال تولید", "neutral"],
  ["awaiting-balance", "در انتظار پرداخت باقی‌مانده", "warning"],
  ["ready-to-ship", "آمادهٔ ارسال", "success"],
  ["shipped", "ارسال شد", "success"],
  ["delivered", "تحویل شد", "success"],
  ["cancelled", "لغو شد", "danger"],
  ["expired", "منقضی شد", "danger"],
];

test("customOrderStatusLabels and customOrderStatusTone cover all 10 statuses", () => {
  assert.equal(Object.keys(customOrderStatusLabels).length, 10);

  for (const [status, label, tone] of expectedRows) {
    assert.equal(customOrderStatusLabels[status], label);
    assert.equal(customOrderStatusTone(status), tone);
  }
});

test("customerCustomOrderAction resolves pay-deposit and pay-balance only in their statuses", () => {
  for (const [status] of expectedRows) {
    if (status === "awaiting-deposit") {
      assert.equal(customerCustomOrderAction(status), "pay-deposit");
    } else if (status === "awaiting-balance") {
      assert.equal(customerCustomOrderAction(status), "pay-balance");
    } else {
      assert.equal(customerCustomOrderAction(status), null);
    }
  }
});
