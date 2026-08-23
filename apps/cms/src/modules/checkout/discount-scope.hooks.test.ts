import assert from "node:assert/strict";
import test from "node:test";

import {
  preventActiveDiscountTargetDelete,
  validateDiscountScopeChange,
  validateDiscountTargetChange,
} from "./discount-scope.hooks";

function request(options: {
  categoryTargets?: number
  discount?: { active: boolean, id: number, scope: "all" | "products" | "categories" }
  productTargets?: number
}) {
  return {
    payload: {
      count: async ({ collection, }: { collection: string }) => ({
        totalDocs: collection === "discount-products"
          ? options.productTargets ?? 0
          : options.categoryTargets ?? 0,
      }),
      findByID: async () => options.discount,
    },
    user: { id: 1 },
  };
}

test("active scoped discount requires a matching target", async () => {
  await assert.rejects(validateDiscountScopeChange({
    data: { active: true, scope: "products", },
    operation: "update",
    originalDoc: { active: false, id: 7, scope: "products", },
    req: request({ productTargets: 0, }) as never,
  } as never), /حداقل یک محصول/);
});

test("scope cannot change while incompatible targets remain", async () => {
  await assert.rejects(validateDiscountScopeChange({
    data: { scope: "all", },
    operation: "update",
    originalDoc: { active: false, id: 7, scope: "products", },
    req: request({ productTargets: 1, }) as never,
  } as never), /رابطه‌های قبلی/);
});

test("junction target must match the current discount scope", async () => {
  await assert.rejects(validateDiscountTargetChange("products")({
    data: { discount: 7, product: 2, },
    operation: "create",
    req: request({ discount: { active: false, id: 7, scope: "categories", }, }) as never,
  } as never), /محدوده تخفیف/);
});

test("last target of an active scoped discount cannot be deleted", async () => {
  await assert.rejects(preventActiveDiscountTargetDelete("categories")({
    id: 3,
    req: {
      payload: {
        count: async () => ({ totalDocs: 1, }),
        findByID: async ({ collection, }: { collection: string }) => collection === "discount-categories"
          ? { discount: { active: true, id: 7, scope: "categories", }, id: 3, }
          : null,
      },
      user: { id: 1 },
    } as never,
  } as never), /آخرین هدف/);
});
