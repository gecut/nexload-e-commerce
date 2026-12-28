import type { Payload, PayloadRequest } from "payload";

import { setTimeout as pause } from "node:timers/promises";

import { sql } from "@payloadcms/db-postgres";
import { createLocalReq, initTransaction, killTransaction } from "payload";

/**
 * Test-only helpers for `*.integration.test.ts` files that let two transactions meet at the same rows. No storefront
 * hears of the writes.
 */

/** A request with an open transaction; the test commits or rolls it back. */
export async function openTransaction(database: Payload): Promise<PayloadRequest> {
  const req = await createLocalReq({ context: { skipRevalidate: true, }, }, database);

  await initTransaction(req);

  return req;
}

/** Resolves when a statement that names `table` waits for a row that another transaction holds. */
export async function untilLockWait(database: Payload, table: "brands" | "product_variants"): Promise<void> {
  const { readPostgres } = await import("@/shared/lib");

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const waiting = await readPostgres(database, sql`
      SELECT pid FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE ${`%${table}%`}
    `);

    if (waiting.length > 0) return;
    await pause(10);
  }
  throw new Error(`No statement waited for a row of ${table}`);
}

/** Whether another transaction could change this model now, without a wait. */
export async function isVariantFree(database: Payload, variantId: number): Promise<boolean> {
  const { postgresTransaction } = await import("@/shared/lib");
  const req = await openTransaction(database);

  try {
    const { rows } = await postgresTransaction(req).execute(sql`
      SELECT id FROM product_variants WHERE id = ${variantId} FOR NO KEY UPDATE SKIP LOCKED
    `);

    return rows.length === 1;
  } finally {
    await killTransaction(req);
  }
}
