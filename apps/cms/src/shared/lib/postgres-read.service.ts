import type { SQL } from "@payloadcms/db-postgres/drizzle";
import type { Payload } from "payload";

import { panelRead } from "./panel-read.service";
import { postgresTransaction } from "./postgres-transaction.service";

/**
 * Runs a read-only `query` for a page of the panel and returns its rows. It never sees the writes of a transaction
 * that is still open, and it has the time limit of `panelRead`.
 * SQL knows no access rule, so the caller checks the role first.
 * Numeric columns (every Payload number field) arrive as strings, and so do `count(*)`, `sum()` and timestamps.
 */
export async function readPostgres<Row extends Record<string, unknown>>(payload: Payload, query: SQL): Promise<Row[]> {
  return panelRead({ payload }, async (req) => (await postgresTransaction(req).execute<Row>(query)).rows);
}
