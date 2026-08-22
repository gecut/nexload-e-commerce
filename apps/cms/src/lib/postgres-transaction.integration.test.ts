import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { Client } from "pg";

import { lockOrderForUpdate } from "./postgres-transaction";
import { classifySuccessfulVerification } from "../modules/payments/payment-verification-policy";

import type { PayloadRequest } from "payload";

// This opt-in test connection is intentionally outside the Turbo task cache.
// eslint-disable-next-line turbo/no-undeclared-env-vars
const databaseUrl = process.env.TEST_DATABASE_URL;

function transactionRequest(client: Client, transactionID: string): PayloadRequest {
  return {
    payload: {
      db: {
        sessions: {
          [transactionID]: { db: drizzle(client), },
        },
      },
    },
    transactionID,
  } as unknown as PayloadRequest;
}

async function waitUntilBlocked(
  observer: Client,
  blockedProcessId: number,
): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const result = await observer.query<{ blocked: boolean }>(
      "SELECT cardinality(pg_blocking_pids($1)) > 0 AS blocked",
      [blockedProcessId],
    );
    if (result.rows[0]?.blocked === true) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("POSTGRES_LOCK_WAS_NOT_OBSERVED");
}

async function withOrderLockFixture(
  run: (context: {
    expiry: Client
    observer: Client
    schemaName: string
    verification: Client
  }) => Promise<void>,
): Promise<void> {
  assert.ok(databaseUrl);
  const observer = new Client({ connectionString: databaseUrl, });
  const expiry = new Client({ connectionString: databaseUrl, });
  const verification = new Client({ connectionString: databaseUrl, });
  const schemaName = `phase0_${randomUUID().replaceAll("-", "")}`;
  await Promise.all([observer.connect(), expiry.connect(), verification.connect()]);
  try {
    await observer.query(`CREATE SCHEMA "${schemaName}"`);
    await observer.query(`
      CREATE TABLE "${schemaName}".orders (
        id integer PRIMARY KEY,
        status text NOT NULL,
        payment_deadline timestamptz,
        stock_released_at timestamptz,
        stock_release_count integer NOT NULL DEFAULT 0
      )
    `);
    await Promise.all([
      expiry.query(`SET search_path TO "${schemaName}"`),
      verification.query(`SET search_path TO "${schemaName}"`),
    ]);
    await run({ expiry, observer, schemaName, verification, });
  } finally {
    await Promise.allSettled([
      expiry.query("ROLLBACK"),
      verification.query("ROLLBACK"),
    ]);
    await observer.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    await Promise.all([observer.end(), expiry.end(), verification.end()]);
  }
}

test("expiry release wins the row lock and verification becomes late", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  await withOrderLockFixture(async ({ expiry, observer, schemaName, verification, }) => {
    await observer.query(`
      INSERT INTO "${schemaName}".orders (id, status, payment_deadline)
      VALUES (1, 'pending-payment', now() - interval '1 minute')
    `);
    await expiry.query("BEGIN");
    const expiringOrder = await lockOrderForUpdate(
      transactionRequest(expiry, "expiry"),
      1,
    );
    assert.equal(expiringOrder?.status, "pending-payment");
    await expiry.query(`
      UPDATE orders
      SET status = 'expired', stock_released_at = now(), stock_release_count = stock_release_count + 1
      WHERE id = 1 AND stock_released_at IS NULL
    `);

    await verification.query("BEGIN");
    const verificationBackend = await verification.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid",
    );
    const verificationLock = lockOrderForUpdate(
      transactionRequest(verification, "verification"),
      1,
    );
    const verificationProcessId = verificationBackend.rows[0]?.pid;
    assert.ok(verificationProcessId);
    await waitUntilBlocked(observer, verificationProcessId);
    await expiry.query("COMMIT");

    const verifiedOrder = await verificationLock;
    assert.ok(verifiedOrder);
    assert.equal(
      classifySuccessfulVerification(verifiedOrder),
      "late-confirmation",
    );
    await verification.query("COMMIT");

    const result = await observer.query<{ stock_release_count: number }>(
      `SELECT stock_release_count FROM "${schemaName}".orders WHERE id = 1`,
    );
    assert.equal(result.rows[0]?.stock_release_count, 1);
  });
});

test("verification lock wins and expiry cannot release stock", {
  skip: databaseUrl ? false : "TEST_DATABASE_URL is not configured",
}, async () => {
  await withOrderLockFixture(async ({ expiry, observer, schemaName, verification, }) => {
    await observer.query(`
      INSERT INTO "${schemaName}".orders (id, status, payment_deadline)
      VALUES (2, 'pending-payment', now() + interval '1 minute')
    `);
    await verification.query("BEGIN");
    const verifiedOrder = await lockOrderForUpdate(
      transactionRequest(verification, "verification"),
      2,
    );
    assert.ok(verifiedOrder);
    assert.equal(classifySuccessfulVerification(verifiedOrder), "fulfill");
    await verification.query("UPDATE orders SET status = 'paid' WHERE id = 2");

    await expiry.query("BEGIN");
    const expiryBackend = await expiry.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid",
    );
    const expiryLock = lockOrderForUpdate(
      transactionRequest(expiry, "expiry"),
      2,
    );
    const expiryProcessId = expiryBackend.rows[0]?.pid;
    assert.ok(expiryProcessId);
    await waitUntilBlocked(observer, expiryProcessId);
    await verification.query("COMMIT");

    const orderAfterVerification = await expiryLock;
    assert.equal(orderAfterVerification?.status, "paid");
    assert.equal(orderAfterVerification?.stockReleasedAt, null);
    await expiry.query("COMMIT");

    const result = await observer.query<{
      stock_release_count: number
      stock_released_at: Date | null
    }>(
      `SELECT stock_release_count, stock_released_at FROM "${schemaName}".orders WHERE id = 2`,
    );
    assert.equal(result.rows[0]?.stock_release_count, 0);
    assert.equal(result.rows[0]?.stock_released_at, null);
  });
});
