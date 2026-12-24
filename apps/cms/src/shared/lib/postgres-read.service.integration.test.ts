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
    const { claimDispatchKey } = await import("@/modules/sms");
    const key = `test:${randomUUID()}`;
    const req = await createLocalReq({ context: { skipRevalidate: true, }, }, payload);

    assert.ok(await initTransaction(req));
    try {
      assert.equal(await claimDispatchKey(req, key), true);
      assert.deepEqual(await readPostgres(payload, sql`SELECT "key" FROM "sms_dispatch_keys" WHERE "key" = ${key}`), []);
    } finally {
      await killTransaction(req);
    }
  });
}
