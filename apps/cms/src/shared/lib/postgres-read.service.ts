import type { SQL } from "@payloadcms/db-postgres/drizzle";
import type { Payload } from "payload";

/**
 * Runs a read-only `query` outside every transaction and returns its rows.
 * SQL knows no access rule, so the caller checks the role first. Nothing here refuses a write either: pass only a
 * SELECT.
 * Numeric columns (every Payload number field) arrive as strings, and so do `count(*)`, `sum()` and timestamps.
 */
export async function readPostgres<Row extends Record<string, unknown>>(payload: Payload, query: SQL): Promise<Row[]> {
  const { rows } = await payload.db.drizzle.execute<Row>(query);

  // Drizzle's row type is a conditional over `Row`, which TypeScript cannot resolve while `Row` is open.
  return rows as Row[];
}
