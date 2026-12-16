import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

import { createLocalReq } from "payload";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const SEARCH_TYPES = ["search.product.sync"] as const;

async function jobReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

/** Removes every search sync row, so a claim sees only the rows this test creates. */
async function deleteSearchEvents(database: Payload): Promise<void> {
  await database.delete({
    collection: "outbox-events",
    overrideAccess: true,
    where: { type: { in: [...SEARCH_TYPES], }, },
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const createdIds: number[] = [];

  before(async () => {
    await deleteSearchEvents(payload);
  });

  after(async () => {
    await payload.delete({
      collection: "outbox-events",
      overrideAccess: true,
      where: { id: { in: createdIds, }, },
    });
  });

  test("claimOutboxEvents claims only the requested types, once", async () => {
    const { claimOutboxEvents } = await import("./outbox-claim.service");
    const now = new Date().toISOString();
    const orderEvent = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "order",
        aggregateId: "1",
        attempts: 0,
        nextAttemptAt: now,
        payload: { orderId: 1, },
        status: "pending",
        type: "order.placed",
      },
      overrideAccess: true,
    });
    const searchEvent = await payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "product",
        aggregateId: "1",
        attempts: 0,
        nextAttemptAt: now,
        payload: { productId: 1, },
        status: "pending",
        type: "search.product.sync",
      },
      overrideAccess: true,
    });

    createdIds.push(orderEvent.id, searchEvent.id);
    const options = {
      claimTimeoutMs: 10 * 60_000,
      limit: 50,
      maxAttempts: 10,
      types: SEARCH_TYPES,
      workerId: randomUUID(),
    };

    assert.deepEqual(await claimOutboxEvents(await jobReq(payload), options), [searchEvent.id]);
    assert.deepEqual(await claimOutboxEvents(await jobReq(payload), options), []);
  });
}
