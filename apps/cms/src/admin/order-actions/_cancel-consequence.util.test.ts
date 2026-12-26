import assert from "node:assert/strict";
import test from "node:test";

import { orderStatuses } from "@repo/schema/orders/order";

import { cancelConsequence } from "./_cancel-consequence.util";

const UNPAID = "سفارش بسته می‌شود و کالاها دوباره قابل فروش می‌شوند.";
const PAID = "سفارش بسته می‌شود و کالاها دوباره قابل فروش می‌شوند. یک «بازگشت وجه» هم باز می‌شود تا پول مشتری را برگردانید.";

test("only an order that waits for its payment closes without a refund", () => {
  for (const status of orderStatuses) {
    assert.equal(cancelConsequence(status), status === "pending-payment" ? UNPAID : PAID, status);
  }
});
