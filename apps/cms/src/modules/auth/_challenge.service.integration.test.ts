import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { commitTransaction, createLocalReq, initTransaction, killTransaction } from "payload";

import { integrationPayload } from "../../../test/integration";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("parallel code attempts stop at five and the stored count is five", async () => {
    const { consumeChallengeAttempt } = await import("./_challenge.service");
    const challenge = await payload.create({
      collection: "auth-challenges",
      data: {
        attempts: 0,
        codeHash: "integration-test-hash",
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        phone: "+989120000000",
        purpose: "login",
        token: randomUUID(),
      },
      overrideAccess: true,
    });

    const results = await Promise.all(
      Array.from({ length: 8 }, async () => {
        const req = await createLocalReq({}, payload);
        await initTransaction(req);
        try {
          const consumed = await consumeChallengeAttempt(req, challenge.id);
          await commitTransaction(req);

          return consumed;
        } catch (error) {
          await killTransaction(req);
          throw error;
        }
      }),
    );
    const stored = await payload.findByID({
      collection: "auth-challenges",
      depth: 0,
      id: challenge.id,
      overrideAccess: true,
    });

    assert.equal(results.filter(Boolean).length, 5);
    assert.equal(results.filter((consumed) => !consumed).length, 3);
    assert.equal(stored.attempts, 5);
  });
}
