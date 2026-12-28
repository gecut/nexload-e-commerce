import type { Payload } from "payload";

import assert from "node:assert/strict";
import test, { after } from "node:test";

import { createFixtureCustomer, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const cleanup: (() => Promise<unknown>)[] = [];
  const { readAwaitedVariants } = await import("@/admin/widgets/_awaited-variants.service");

  after(async () => {
    for (const run of cleanup.reverse()) await run();
  });

  async function awaitedVariant(customers: number) {
    const variant = await createFixtureVariant(database, { stockQuantity: 0 });

    for (let index = 0; index < customers; index += 1) {
      const customer = await createFixtureCustomer(database);

      await database.create({
        collection: "stock-alerts",
        data: {
          customer: customer.id,
          requestedAt: new Date().toISOString(),
          status: "waiting",
          variant: variant.id,
        },
        overrideAccess: true,
      });
    }

    return variant;
  }

  const alertsOf = async (variant: number) => (await database.count({
    collection: "stock-alerts", overrideAccess: true, where: { variant: { equals: variant } },
  })).totalDocs;
  const deleteVariant = (id: number) => (
    database.delete({ collection: "product-variants", context, id, overrideAccess: true })
  );

  test("a model goes together with the alerts of its customers", async () => {
    const variant = await awaitedVariant(2);

    assert.equal(await alertsOf(variant.id), 2);
    await deleteVariant(variant.id);
    assert.equal(await alertsOf(variant.id), 0);
  });

  test("a model in a cart is refused in Persian, and keeps its alerts", async () => {
    const variant = await awaitedVariant(1);
    const customer = await createFixtureCustomer(database);
    const cart = await database.create({
      collection: "carts", context, data: { customer: customer.id, status: "active" }, overrideAccess: true,
    });
    const item = await database.create({
      collection: "cart-items", context, data: { cart: cart.id, quantity: 1, variant: variant.id }, overrideAccess: true,
    });

    cleanup.push(
      () => deleteVariant(variant.id),
      () => database.delete({ collection: "carts", context, id: cart.id, overrideAccess: true }),
      () => database.delete({ collection: "cart-items", context, id: item.id, overrideAccess: true }),
    );

    await assert.rejects(deleteVariant(variant.id), {
      message: "این مدل به سبد خرید مشتری‌ها اضافه شده و حذف نمی‌شود. به‌جای حذف، «فعال» را خاموش کنید.",
      status: 409,
    });
    assert.equal(await alertsOf(variant.id), 1);
  });

  test("the start page counts only the customers who still wait, the most awaited model first", async () => {
    const less = await awaitedVariant(1);
    const more = await awaitedVariant(2);
    const { docs } = await database.find({
      collection: "stock-alerts", limit: 1, overrideAccess: true, where: { variant: { equals: less.id } },
    });

    cleanup.push(() => deleteVariant(less.id), () => deleteVariant(more.id));
    const req = { payload: database } as Parameters<typeof readAwaitedVariants>[0];
    const mine = async () => (await readAwaitedVariants(req, 10_000)).filter(({ id }) => id === less.id || id === more.id);

    assert.deepEqual((await mine()).map(({ id, waiting }) => [id, waiting]), [[more.id, 2], [less.id, 1]]);
    await database.update({
      collection: "stock-alerts", data: { status: "cancelled" }, id: docs[0]?.id ?? 0, overrideAccess: true,
    });
    assert.deepEqual((await mine()).map(({ id, waiting }) => [id, waiting]), [[more.id, 2]]);
  });
}
