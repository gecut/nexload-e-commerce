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

  test("claimDispatchKey is true once, then false, and the transaction stays writable", async () => {
    const { claimDispatchKey } = await import("./dispatch-key.service");
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const key = `test:${randomUUID()}`;
    const first = await localReq(payload);

    assert.ok(await initTransaction(first));
    assert.equal(await claimDispatchKey(first, key), true);
    await commitTransaction(first);

    const second = await localReq(payload);
    const receptor = uniqueReceptor();

    assert.ok(await initTransaction(second));
    assert.equal(await claimDispatchKey(second, key), false);
    // A unique violation would have aborted the transaction: this write proves it did not.
    await enqueueSms(second, { template: "order-placed", to: receptor, tokens: { token: "1", }, });
    await commitTransaction(second);
    assert.equal((await messagesFor(payload, receptor)).totalDocs, 1);

    const rows = await payload.find({ collection: "sms-dispatch-keys", depth: 0, overrideAccess: true, where: { key: { equals: key, }, }, });

    assert.equal(rows.totalDocs, 1);
  });

  test("two claims of one key inside a transaction give true then false", async () => {
    const { claimDispatchKey } = await import("./dispatch-key.service");
    const key = `test:${randomUUID()}`;
    const req = await localReq(payload);

    assert.ok(await initTransaction(req));
    assert.equal(await claimDispatchKey(req, key), true);
    assert.equal(await claimDispatchKey(req, key), false);
    await commitTransaction(req);
  });
}
