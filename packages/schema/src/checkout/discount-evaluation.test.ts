import assert from "node:assert/strict";
import { describe, it } from "node:test";

const now = "2026-08-22T12:00:00.000Z";

const baseDiscount = {
  active: true,
  basisPoints: 2_000,
  categoryIds: [] as number[],
  customerUsageCount: 0,
  endsAt: "2026-08-23T00:00:00.000Z",
  fixedAmount: null,
  kind: "percentage" as const,
  maxDiscount: null,
  minSubtotal: 0,
  perCustomerLimit: null,
  productIds: [] as number[],
  scope: "all" as const,
  startsAt: "2026-08-21T00:00:00.000Z",
  totalUsageCount: 0,
  usageLimit: null,
};

const items = [
  { categoryIds: [100], lineTotal: 10_000, productId: 1, },
  { categoryIds: [200], lineTotal: 20_000, productId: 2, }
];

describe(
  "discount evaluation", () => {
    it(
      "exports the canonical evaluator and result schemas", async () => {
        const schemaModule = await import("../index");
        const evaluator = Reflect.get(
          schemaModule, "evaluateDiscount"
        );
        const resultSchema = Reflect.get(
          schemaModule, "discountEvaluationResultSchema"
        );
        const reasonSchema = Reflect.get(
          schemaModule, "discountRejectionReasonSchema"
        );

        assert.equal(
          typeof evaluator, "function"
        );
        assert.equal(
          typeof resultSchema, "object"
        );
        assert.equal(
          typeof reasonSchema, "object"
        );
      }
    );

    it(
      "calculates percentage discounts from eligible product subtotal and caps max discount afterwards", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        const result = evaluateDiscount({
          discount: {
            ...baseDiscount,
            maxDiscount: 1_500,
            minSubtotal: 9_000,
            productIds: [1],
            scope: "products",
          },
          items,
          now,
        });

        assert.deepEqual(
          result, {
            status: "applied",
            scope: "products",
            eligibleSubtotal: 10_000,
            discountAmount: 1_500,
            discountedSubtotal: 28_500,
          }
        );
      }
    );

    it(
      "applies an all-scope discount to every mixed-cart line exactly once", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        const result = evaluateDiscount({
          discount: baseDiscount,
          items: [
            {
              categoryIds: [
                100,
                200
              ], lineTotal: 10_000, productId: 1,
            },
            { categoryIds: [200], lineTotal: 20_000, productId: 2, }
          ],
          now,
        });

        assert.deepEqual(
          result, {
            status: "applied",
            scope: "all",
            eligibleSubtotal: 30_000,
            discountAmount: 6_000,
            discountedSubtotal: 24_000,
          }
        );
      }
    );

    it(
      "matches category targets in a mixed cart without double-counting a line", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        const result = evaluateDiscount({
          discount: {
            ...baseDiscount,
            categoryIds: [
              100,
              200
            ],
            fixedAmount: 40_000,
            kind: "fixed",
            scope: "categories",
          },
          items,
          now,
        });

        assert.deepEqual(
          result, {
            status: "applied",
            scope: "categories",
            eligibleSubtotal: 30_000,
            discountAmount: 30_000,
            discountedSubtotal: 0,
          }
        );
      }
    );

    it(
      "applies minimum subtotal to eligible lines rather than the whole cart", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        const result = evaluateDiscount({
          discount: {
            ...baseDiscount,
            minSubtotal: 15_000,
            productIds: [1],
            scope: "products",
          },
          items,
          now,
        });

        assert.deepEqual(
          result, {
            status: "rejected",
            reason: "minimum-subtotal",
            scope: "products",
            eligibleSubtotal: 10_000,
            discountAmount: 0,
            discountedSubtotal: 30_000,
          }
        );
      }
    );

    it(
      "returns typed rejection reasons for no eligibility, time, and usage limits", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        const cases = [
          {
            discount: { ...baseDiscount, productIds: [99], scope: "products" as const, },
            reason: "not-eligible",
          },
          {
            discount: { ...baseDiscount, endsAt: now, },
            reason: "expired",
          },
          {
            discount: { ...baseDiscount, totalUsageCount: 2, usageLimit: 2, },
            reason: "usage-limit",
          },
          {
            discount: { ...baseDiscount, customerUsageCount: 1, perCustomerLimit: 1, },
            reason: "customer-usage-limit",
          }
        ];

        for (const testCase of cases) {
          const result = evaluateDiscount({ discount: testCase.discount, items, now, });
          assert.equal(
            result.status, "rejected"
          );
          assert.equal(
            result.status === "rejected" ? result.reason : null, testCase.reason
          );
        }
      }
    );

    it(
      "returns not-applied when no discount was requested", async () => {
        const { evaluateDiscount, } = await import("./discount-evaluation");
        assert.deepEqual(
          evaluateDiscount({ discount: null, items, now, }), {
            status: "not-applied",
            scope: null,
            eligibleSubtotal: 0,
            discountAmount: 0,
            discountedSubtotal: 30_000,
          }
        );
      }
    );
  }
);
