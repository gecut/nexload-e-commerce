import type { Payload } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { commitTransaction, killTransaction } from "payload";

import { createFixtureVariant, fixtureStaffUser } from "../../../test/commerce-fixtures";
import { integrationPayload } from "../../../test/integration";
import { openTransaction, untilLockWait } from "../../../test/lock-fixtures";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database: Payload = payload;
  const context = { skipRevalidate: true } as const;
  const { relationId } = await import("@/shared/lib");

  const createBrand = async () => database.create({
    collection: "brands",
    context,
    data: { slug: `fixture-${randomUUID()}`, slugLock: false, title: "برند آزمایشی" },
    overrideAccess: true,
  });
  const deleteAs = async (role: "admin" | "employee", id: number) => database.delete({
    collection: "brands", context, id, overrideAccess: false, user: fixtureStaffUser(role) as never,
  });
  const brandsLeft = async (id: number) => (await database.count({
    collection: "brands", overrideAccess: true, where: { id: { equals: id } },
  })).totalDocs;

  test("an admin deletes a brand that no product uses, support does not", async () => {
    const { id } = await createBrand();

    await assert.rejects(deleteAs("employee", id), { status: 403 });
    assert.equal(await brandsLeft(id), 1);
    await deleteAs("admin", id);
    assert.equal(await brandsLeft(id), 0);
  });

  test("a brand with products stays, in Persian, also when none of them is published", async () => {
    const { id } = await createBrand();
    const products: number[] = [];

    for (let index = 0; index < 2; index += 1) {
      const { product } = await createFixtureVariant(database, { product: { brand: id }, stockQuantity: 0 });

      products.push(relationId(product));
    }
    const setBrand = async (product: number, brand: null | number) => database.update({
      collection: "products", context, data: { brand }, id: product, overrideAccess: true,
    });

    await assert.rejects(deleteAs("admin", id), {
      message: "این برند ۲ محصول دارد و حذف نمی‌شود. اول برند آن محصول‌ها را عوض یا خالی کنید.",
      status: 409,
    });
    const { docs } = await database.find({
      collection: "products", depth: 0, overrideAccess: true, where: { brand: { equals: id } },
    });

    assert.deepEqual(new Set(docs.map((product) => product.id)), new Set(products));
    for (const product of products) await setBrand(product, null);
    await deleteAs("admin", id);
    assert.equal(await brandsLeft(id), 0);
  });

  test("a product that gets the brand at the same moment keeps it", async () => {
    const { id } = await createBrand();
    const { product } = await createFixtureVariant(database, { stockQuantity: 0 });
    const editor = await openTransaction(database);

    try {
      await database.update({
        collection: "products", data: { brand: id }, id: relationId(product), overrideAccess: true, req: editor,
      });
      const deleted = assert.rejects(deleteAs("admin", id), { status: 409 });

      await untilLockWait(database, "brands");
      await commitTransaction(editor);
      await deleted;
      assert.equal(await brandsLeft(id), 1);
    } finally {
      await killTransaction(editor);
    }
  });
}
