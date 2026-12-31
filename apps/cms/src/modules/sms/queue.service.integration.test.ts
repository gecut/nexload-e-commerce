import type { Payload, PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import "@repo/contracts/sms-templates";
import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

const OTP_TTL_MS = 600_000;
const OTP_TTL_TOLERANCE_MS = 5_000;

async function localReq(database: Payload): Promise<PayloadRequest> {
  return createLocalReq({ context: { skipRevalidate: true, }, }, database);
}

function uniqueReceptor(): string {
  return `0912${String(Math.floor(Math.random() * 10_000_000)).padStart(7, "0")}`;
}

function messagesFor(database: Payload, receptor: string) {
  return database.find({
    collection: "sms-messages",
    depth: 0,
    overrideAccess: true,
    where: { receptor: { equals: receptor, }, },
  });
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("enqueueSms in a committed transaction stores one queued message without expiry", async () => {
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const req = await localReq(payload);
    const receptor = uniqueReceptor();

    assert.ok(await initTransaction(req));
    const result = await enqueueSms(req, { template: "order-placed", to: receptor, tokens: { token: "1042", }, });

    await commitTransaction(req);
    assert.equal(result.queued, true);
    const found = await messagesFor(payload, receptor);

    assert.equal(found.totalDocs, 1);
    assert.equal(found.docs[0]?.expiresAt ?? null, null);
    assert.equal(found.docs[0]?.status, "queued");
  });

  test("enqueueSms in a killed transaction leaves no message", async () => {
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const req = await localReq(payload);
    const receptor = uniqueReceptor();

    assert.ok(await initTransaction(req));
    await enqueueSms(req, { template: "order-placed", to: receptor, tokens: { token: "1042", }, });
    await killTransaction(req);
    assert.equal((await messagesFor(payload, receptor)).totalDocs, 0);
  });

  test("an otp message expires about ten minutes after it is queued", async () => {
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const req = await localReq(payload);
    const receptor = uniqueReceptor();
    const before = Date.now();

    await enqueueSms(req, { template: "otp", to: receptor, tokens: { token: "123456", }, });
    const found = await messagesFor(payload, receptor);
    const expiresAt = found.docs[0]?.expiresAt;

    assert.ok(expiresAt);
    assert.ok(Math.abs(new Date(expiresAt).getTime() - (before + OTP_TTL_MS)) <= OTP_TTL_TOLERANCE_MS);
  });

  test("a repeated idempotency key queues nothing, and the transaction stays writable", async () => {
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const idempotencyKey = `test:${randomUUID()}`;
    const receptor = uniqueReceptor();
    const message = { template: "order-placed", to: receptor, tokens: { token: "1042", }, } as const;
    const first = await localReq(payload);

    assert.ok(await initTransaction(first));
    const queued = await enqueueSms(first, message, { idempotencyKey, });

    await commitTransaction(first);
    assert.ok(queued.queued);

    const second = await localReq(payload);

    assert.ok(await initTransaction(second));
    assert.deepEqual(await enqueueSms(second, message, { idempotencyKey, }), { id: queued.id, queued: false, reason: "duplicate", });
    // A unique violation would have aborted the transaction: this write proves it did not.
    await enqueueSms(second, message);
    await commitTransaction(second);
    assert.equal((await messagesFor(payload, receptor)).totalDocs, 2);
  });

  test("the purge job deletes a finished message past the retention and keeps the others", async () => {
    const { smsPurgeJob } = await import("./purge.job");
    const receptor = uniqueReceptor();
    const old = new Date(Date.now() - 91 * 24 * 60 * 60_000).toISOString();
    const recent = new Date(Date.now() - 89 * 24 * 60 * 60_000).toISOString();

    for (const [status, updatedAt] of [["sent", old], ["failed", old], ["queued", old], ["sent", recent]] as const) {
      await payload.db.create({
        collection: "sms-messages",
        data: {
          claims: 0, createdAt: updatedAt, heldTries: 0, mode: "queued", receptor, status, template: "order-placed", tokens: { token: "1042", }, tries: 1, updatedAt,
        },
      });
    }
    const { handler } = smsPurgeJob;

    assert.ok(typeof handler === "function");
    await handler({ req: await localReq(payload), } as Parameters<typeof handler>[0]);

    assert.deepEqual((await messagesFor(payload, receptor)).docs.map(({ status, }) => status).sort(), ["queued", "sent"]);
  });
}
