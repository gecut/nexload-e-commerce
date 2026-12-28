import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { orderReturnSchema } from "@repo/contracts/cms";
import { createLocalReq } from "payload";

import { createFixtureCustomer, createFixtureOrder, createFixtureVariant } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const { customerOrderReturns } = await import("@/modules/returns");

  /** A literal 1×1 transparent PNG. */
  const ONE_PIXEL_PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  );

  test("the requests of an order come newest first, with their line and photos, and none of another order", async () => {
    const customer = await createFixtureCustomer(database);
    const variant = await createFixtureVariant(database, { stockQuantity: 5, });
    const orderWithRequests = async (descriptions: string[]) => {
      const order = await createFixtureOrder(database, { customer, items: [{ quantity: 2, variant, }], status: "delivered", });
      const { docs: items } = await database.find({
        collection: "order-items", depth: 0, overrideAccess: true, where: { order: { equals: order.id, }, },
      });
      const requests = [];

      for (const description of descriptions) {
        requests.push(await database.create({
          collection: "order-returns",
          data: {
            customer: customer.id,
            description,
            order: order.id,
            orderItem: items[0]?.id ?? 0,
            quantity: 1,
            reason: "size",
            status: "pending",
          },
          overrideAccess: true,
        }));
      }

      return { items, order, requests };
    };
    const { items, order, requests } = await orderWithRequests(["اولی", "دومی"]);

    await orderWithRequests(["سفارش دیگر"]);
    const photo = await database.create({
      collection: "return-photos",
      data: { orderReturn: requests[0]?.id ?? 0, },
      file: { data: ONE_PIXEL_PNG, mimetype: "image/png", name: `fixture-${randomUUID()}.png`, size: ONE_PIXEL_PNG.length, },
      overrideAccess: true,
    });

    try {
      const found = await customerOrderReturns(await createLocalReq({}, database), order.id, items);

      assert.deepEqual(
        found.map(({ description, item, photoIds }) => ({ description, item, photoIds })),
        [
          {
            description: "دومی",
            item: { id: items[0]?.id, title: "محصول آزمایشی", variantTitle: "پیش‌فرض" },
            photoIds: [],
          },
          {
            description: "اولی",
            item: { id: items[0]?.id, title: "محصول آزمایشی", variantTitle: "پیش‌فرض" },
            photoIds: [photo.id],
          },
        ],
      );
      assert.deepEqual(found.map((request) => orderReturnSchema.safeParse(request).success), [true, true]);
    } finally {
      // The row takes its file from the disk with it.
      await database.delete({ collection: "return-photos", id: photo.id, overrideAccess: true, });
    }
  });
}
