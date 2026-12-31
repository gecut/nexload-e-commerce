import assert from "node:assert/strict";
import test from "node:test";

import { type DescribeAttemptOutput, mapAttemptResult, paymentResultQuery, paymentResultRedirect } from "./_result-mapping.util";

const order = { orderId: 7, purpose: "full", targetType: "order", } as const;

function described (overrides: Partial<DescribeAttemptOutput> = {}): DescribeAttemptOutput {
  return { attemptStatus: "paid", rejectionReason: null, settlement: "paid", target: order, ...overrides, };
}

const cases: {
  description: DescribeAttemptOutput | null
  expected: string
  late?: boolean
  name: string
  status: Parameters<typeof mapAttemptResult>[0]["status"]
}[] = [
  { description: described(), expected: "outcome=succeeded&target=order&orderId=7", name: "paid and booked", status: "paid", },
  {
    description: described({ rejectionReason: "order-expired", settlement: "late", }),
    expected: "outcome=rejected&target=order&orderId=7&reason=order-expired",
    name: "late on an expired order",
    status: "paid",
  },
  {
    description: described({ rejectionReason: "order-cancelled", settlement: "late", }),
    expected: "outcome=rejected&target=order&orderId=7&reason=order-cancelled",
    name: "late on a cancelled order",
    status: "paid",
  },
  {
    description: described({ rejectionReason: "order-already-paid", settlement: "late", }),
    expected: "outcome=rejected&target=order&orderId=7&reason=order-already-paid",
    name: "late on a paid order",
    status: "paid",
  },
  {
    description: described({ rejectionReason: "amount-mismatch", settlement: "mismatch", }),
    expected: "outcome=rejected&target=order&orderId=7&reason=amount-mismatch",
    name: "amount mismatch",
    status: "paid",
  },
  {
    description: described({ settlement: null, }),
    expected: "outcome=pending&target=order&orderId=7",
    name: "paid before the handler booked it",
    status: "paid",
  },
  {
    description: described({ settlement: null, }),
    expected: "outcome=rejected&target=order&orderId=7",
    late: true,
    name: "late before the handler booked it",
    status: "paid",
  },
  {
    description: described(),
    expected: "outcome=succeeded&target=order&orderId=7",
    late: true,
    name: "booked as paid although the query says late",
    status: "paid",
  },
  {
    description: described({ attemptStatus: "failed", settlement: null, }),
    expected: "outcome=failed&target=order&orderId=7",
    name: "failed",
    status: "failed",
  },
  {
    description: described({ attemptStatus: "cancelled", settlement: null, }),
    expected: "outcome=cancelled&target=order&orderId=7",
    name: "cancelled",
    status: "cancelled",
  },
  {
    description: described({ attemptStatus: "verifying", settlement: null, }),
    expected: "outcome=pending&target=order&orderId=7",
    name: "pending",
    status: "pending",
  },
  { description: described(), expected: "outcome=error", name: "error", status: "error", },
  { description: null, expected: "outcome=error", name: "no description", status: "paid", },
];

for (const { description, expected, late, name, status, } of cases) {
  test(`${name} maps to ${expected}`, () => {
    assert.equal(mapAttemptResult({ description, ...(late ? { late, } : {}), status, }).toString(), expected);
  });
}

test("a late settlement without a known reason is rejected without a reason", () => {
  assert.equal(
    mapAttemptResult({ description: described({ settlement: "late", target: null, }), status: "paid", }).toString(),
    "outcome=rejected"
  );
});

test("the result query of an order names the order", () => {
  assert.equal(
    paymentResultQuery("succeeded", { reason: null, target: order, }).toString(),
    "outcome=succeeded&target=order&orderId=7",
  );
});

test("the result query without a target carries the outcome only", () => {
  assert.equal(paymentResultQuery("error").toString(), "outcome=error");
});

test("the result redirect is a 303 to the web result page that is never cached", () => {
  const response = paymentResultRedirect("https://shop.test", paymentResultQuery("error"));

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("location"), "https://shop.test/payment/result?outcome=error");
});
