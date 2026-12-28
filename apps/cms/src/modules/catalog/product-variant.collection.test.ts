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

const sale = { saleFrom: "2026-12-27T08:00:00.000Z", salePrice: 80, saleUntil: "2026-12-28T08:00:00.000Z" };

test("a model without a sale, or with a whole one below its price, is saved", async () => {
  await assert.doesNotReject(save({ price: 100 }));
  await assert.doesNotReject(save({ price: 100, saleFrom: null, salePrice: null, saleUntil: null }));
  await assert.doesNotReject(save({ ...sale, price: 100 }));
});

test("a sale needs its price, its start and its end together, also when only one of them is sent", async () => {
  const refusal = {
    message: "برای حراج، قیمت، شروع و پایان آن را با هم پر کنید. اگر حراج ندارید، هر سه را خالی بگذارید.",
    status: 400,
  };

  await assert.rejects(save({ price: 100, salePrice: 80 }), refusal);
  await assert.rejects(save({ saleUntil: null }, { ...sale, price: 100 }), refusal);
  await assert.doesNotReject(save({ saleFrom: null, salePrice: null, saleUntil: null }, { ...sale, price: 100 }));
});

test("the sale price must be lower than the price, also when only the price is sent", async () => {
  const refusal = { message: "«قیمت حراج» باید از «قیمت فروش» کمتر باشد." };

  await assert.rejects(save({ ...sale, price: 80 }), refusal);
  await assert.rejects(save({ price: 70 }, { ...sale, price: 100 }), refusal);
});

test("a sale must end after it starts", async () => {
  await assert.rejects(save({ ...sale, price: 100, saleUntil: sale.saleFrom }), {
    message: "«پایان حراج» باید بعد از «شروع حراج» باشد.",
  });
});
