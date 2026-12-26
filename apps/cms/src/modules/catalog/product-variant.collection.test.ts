import assert from "node:assert/strict";
import test from "node:test";

import { ProductVariants } from "./product-variant.collection";

/** Runs the check before a save of a variant. */
async function save(data: Record<string, unknown>, originalDoc?: Record<string, unknown>) {
  for (const hook of ProductVariants.hooks?.beforeChange ?? []) {
    await hook({ data, operation: originalDoc ? "update" : "create", originalDoc } as never);
  }
}

const steps = (...quantities: number[]) => ({
  pricingTiers: quantities.map((minimumQuantity) => ({ discountBasisPoints: 500, minimumQuantity })),
});

test("steps with a growing number are saved", async () => {
  await assert.doesNotReject(save(steps(10, 50, 100)));
  await assert.doesNotReject(save(steps()));
});

test("a step that is not larger than the one before it is refused by its number", async () => {
  for (const [quantities, number] of [[[10, 10], "۲"], [[50, 10], "۲"], [[10, 50, 10], "۳"]] as const) {
    await assert.rejects(save(steps(...quantities)), {
      message: `تعداد هر پله باید از پله قبلی بیشتر باشد. پله ${number} را درست کنید.`,
    });
  }
});

test("the price before a discount must be higher, also when only one of the two is sent", async () => {
  const refusal = { message: "«قیمت قبل از تخفیف» باید از «قیمت فروش» بیشتر باشد. اگر تخفیف ندارید، آن را خالی بگذارید." };

  await assert.rejects(save({ compareAtPrice: 100, price: 100 }), refusal);
  await assert.rejects(save({ price: 200 }, { compareAtPrice: 150, price: 100 }), refusal);
  await assert.doesNotReject(save({ compareAtPrice: null }, { compareAtPrice: 150, price: 200 }));
  await assert.doesNotReject(save({ compareAtPrice: 300, price: 200 }));
});
