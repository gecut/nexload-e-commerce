import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { sql } from "@payloadcms/db-postgres/drizzle";
import { createLocalReq, initTransaction, killTransaction } from "payload";

import { integrationPayload } from "../../../test/integration";
import { readPostgres } from "./postgres-read.service";

const payload = await integrationPayload();

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  test("readPostgres returns the rows of a query with a parameter", async () => {
    assert.deepEqual(await readPostgres(payload, sql`SELECT ${1250}::int AS total`), [{ total: 1250 }]);
  });

  test("readPostgres does not see the writes of an open transaction", async () => {
    const { enqueueSms } = await import("@nexload-sdk/sms/payload");
    const key = `test:${randomUUID()}`;
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);

    assert.ok(await initTransaction(req));
    try {
      await enqueueSms(req, { template: "order-placed", to: "09120000000", tokens: { token: "1042", }, }, { idempotencyKey: key, });
      assert.deepEqual(await readPostgres(payload, sql`SELECT "id" FROM "sms_messages" WHERE "idempotency_key" = ${key}`), []);
    } finally {
      await killTransaction(req);
    }
  });
}
