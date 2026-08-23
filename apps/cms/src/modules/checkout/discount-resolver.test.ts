import assert from "node:assert/strict";
import test from "node:test";

import { resolveDiscountEvaluation } from "./discount-resolver";

test("discount resolver batches categories, targets and usage counts", async () => {
  const calls: string[] = [];
  const discount = {
    active: true,
    basisPoints: 1_000,
    code: "summer",
    endsAt: "2026-08-23T00:00:00.000Z",
    fixedAmount: null,
    id: 9,
    kind: "percentage",
    maxDiscount: null,
    minSubtotal: 0,
    perCustomerLimit: null,
    scope: "products",
    startsAt: "2026-08-21T00:00:00.000Z",
    usageLimit: null,
  } as const;
  const req = {
    payload: {
      count: async ({ collection, }: { collection: string }) => {
        calls.push(`count:${collection}`);
        return { totalDocs: 0, };
      },
      find: async ({ collection, }: { collection: string }) => {
        calls.push(`find:${collection}`);
        if (collection === "discounts") return { docs: [discount], };
        if (collection === "product-categories") {
          return { docs: [
            { category: 100, product: 1, },
            { category: 100, product: 2, },
          ], };
        }
        if (collection === "discount-products") {
          return { docs: [{ discount: 9, product: 1, }], };
        }
        return { docs: [], };
      },
    },
    user: { id: 1, },
  };

  const resolved = await resolveDiscountEvaluation({
    customerId: 5,
    discountCode: " SUMMER ",
    items: [
      { lineTotal: 10_000, productId: 1, },
      { lineTotal: 20_000, productId: 2, },
    ],
    now: "2026-08-22T12:00:00.000Z",
    req: req as never,
  });

  assert.equal(resolved.discount?.id, 9);
  assert.deepEqual(resolved.result, {
    discountAmount: 1_000,
    discountedSubtotal: 29_000,
    eligibleSubtotal: 10_000,
    scope: "products",
    status: "applied",
  });
  assert.equal(calls.filter((call) => call === "find:product-categories").length, 1);
  assert.equal(calls.filter((call) => call === "find:discount-products").length, 1);
  assert.equal(calls.filter((call) => call === "count:discount-redemptions").length, 2);
});
