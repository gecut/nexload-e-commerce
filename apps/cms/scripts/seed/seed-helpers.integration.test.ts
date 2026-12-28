import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { createFixtureStaff } from "../../test/commerce-fixtures";
import { integrationPayload } from "../../test/integration";
import { upsert } from "./seed-helpers";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("a product upsert starts with empty review aggregates and keeps the counts on a reseed", async () => {
    const { EMPTY_REVIEW_AGGREGATES } = await import("@/modules/reviews");
    const admin = await createFixtureStaff(payload, "admin");
    const runtime = { admin, now: new Date(), payload, summary: {}, };
    const slug = `seed-${randomUUID()}`;
    const row = { slug, slugLock: false, status: "draft", title: "محصول بذر", } as const;
    const createOnly = { ...EMPTY_REVIEW_AGGREGATES, salesScore: 0, };
    const where = { slug: { equals: slug, }, };

    const created = await upsert(runtime, "products", where, row, createOnly);

    assert.deepEqual({ ratingSum: created.ratingSum, reviewCount: created.reviewCount, }, { ratingSum: 0, reviewCount: 0, });

    await payload.update({
      collection: "products",
      context: { skipRevalidate: true, },
      data: { ratingSum: 9, reviewCount: 2, },
      id: created.id,
      overrideAccess: true,
    });

    const reseeded = await upsert(runtime, "products", where, row, createOnly);

    assert.deepEqual({ ratingSum: reseeded.ratingSum, reviewCount: reseeded.reviewCount, }, { ratingSum: 9, reviewCount: 2, });
  });
}
