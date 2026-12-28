import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { notificationOutboxEventSchema } from "@repo/contracts/cms";

import { projectNotificationEvent } from "@/modules/notifications/_event-projection.service";
import { postgresTransaction } from "@/shared/lib";

/** The columns that a statement of the shop fills with `now()`, which no clock of this process moves. */
const databaseTimes = [
  ["orders", "stock_released_at"],
  ["orders", "updated_at"],
  ["payment_settlements", "created_at"],
  ["payment_settlements", "updated_at"],
  ["product_variants", "updated_at"],
] as const;

/**
 * Moves the times that PostgreSQL wrote in this transaction to the time of the story. `now()` is one value from the
 * start to the end of a transaction, so it marks exactly these values.
 */
export async function alignDatabaseTimes(req: PayloadRequest): Promise<void> {
  const moment = new Date().toISOString();

  for (const [table, column] of databaseTimes) {
    await postgresTransaction(req).execute(sql`
      UPDATE ${sql.identifier(table)}
      SET ${sql.identifier(column)} = ${moment}
      WHERE ${sql.identifier(column)} = now()::timestamptz(3)
    `);
  }
}

/**
 * Does the work of the outbox jobs for the events of this transaction: the customer's messages are written as the
 * projector writes them, and every event is stored as delivered. The SMS settings of a demo shop send nothing.
 */
export async function deliverOutbox(req: PayloadRequest): Promise<void> {
  const database = postgresTransaction(req);
  const { rows } = await database.execute<{ id: number; payload: unknown; type: string }>(sql`
    SELECT id, type, payload FROM outbox_events
    WHERE status = 'pending' AND xmin = pg_current_xact_id()::xid
    ORDER BY id
  `);

  for (const { id, payload, type } of rows) {
    const event = notificationOutboxEventSchema.safeParse({ payload, type, });

    // The other events only refresh the search index, which reads the shop as a whole when it is first built.
    if (event.success) await projectNotificationEvent(req, id, event.data, new Date());
  }
  if (rows.length === 0) return;
  const moment = new Date().toISOString();

  await database.execute(sql`
    UPDATE outbox_events
    SET status = 'delivered', attempts = 1, delivered_at = ${moment}, updated_at = ${moment}
    WHERE status = 'pending' AND xmin = pg_current_xact_id()::xid
  `);
}
