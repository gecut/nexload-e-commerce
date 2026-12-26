import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import type { Order, ProductVariant } from "@/generated/payload-types";

import { createFixtureCustomer, createFixtureOrder, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const DAY_MS = 86_400_000;

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { startOfTehranDay } = await import("@/shared/lib");
  const { readBestSellers } = await import("./_best-sellers.service");
  const req = await createLocalReq({}, database);
  const customer = await createFixtureCustomer(database);

  // A day far ahead that no other run uses: the test database is shared.
  const now = new Date(Date.UTC(2100, 0, 1, 21) + randomInt(0, 580_000) * DAY_MS);
  const today = startOfTehranDay(now);
  const oldestDay = new Date(today.getTime() - 29 * DAY_MS);

  const sell = (variant: ProductVariant, quantity: number, status: Order["status"], createdAt: Date) => (
    createFixtureOrder(database, { createdAt, customer, items: [{ quantity, variant }], status })
  );

  test("the models with the most pieces sold in 30 days in Tehran come first, with their newest names", async () => {
    const [modelA, modelB, modelC] = [
      await createFixtureVariant(database, { stockQuantity: 1 }),
      await createFixtureVariant(database, { stockQuantity: 1 }),
      await createFixtureVariant(database, { stockQuantity: 1 }),
    ];

    // The newer order is written first, so the row that was stored last does not have the newest name.
    const newest = await sell({ ...modelA, title: "نام تازه" }, 3, "paid", today);

    await database.update({
      collection: "order-items",
      data: { productSnapshot: { title: "محصول با نام تازه" } },
      overrideAccess: true,
      where: { order: { equals: newest.id } },
    });
    await sell({ ...modelA, title: "نام قدیمی" }, 2, "delivered", oldestDay);
    await sell({ ...modelA, title: "نام قدیمی" }, 1, "shipped", oldestDay);
    await sell(modelA, 50, "paid", new Date(oldestDay.getTime() - 1_000));
    await sell(modelA, 50, "paid", new Date(today.getTime() + DAY_MS));
    await sell(modelB, 4, "processing", today);
    await sell(modelC, 100, "pending-payment", today);
    await sell(modelC, 100, "cancelled", today);
    await sell(modelC, 100, "expired", today);

    const expected = [
      { product: "محصول با نام تازه", quantity: 6, title: "نام تازه", variantId: String(modelA.id) },
      { product: "محصول آزمایشی", quantity: 4, title: "پیش‌فرض", variantId: String(modelB.id) },
    ];

    assert.deepEqual(await readBestSellers(req, now), expected);
    assert.deepEqual(await readBestSellers(req, now, 1), expected.slice(0, 1));
  });

  test("before the first sale there is no best seller", async () => {
    assert.deepEqual(await readBestSellers(req, new Date("2001-05-01T12:00:00Z")), []);
  });
}
