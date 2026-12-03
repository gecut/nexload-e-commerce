import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { postgresTransaction } from "../lib/postgres-transaction";

export type CommerceQueueBacklog = {
  notificationDeliveryFailed: number
  notificationDeliveryPending: number
  outboxFailed: number
  outboxPending: number
};

type BacklogRow = {
  notification_delivery_failed: number
  notification_delivery_pending: number
  outbox_failed: number
  outbox_pending: number
};

export async function readCommerceQueueBacklog(
  req: PayloadRequest,
): Promise<CommerceQueueBacklog> {
  const started = await initTransaction(req);

  try {
    const result = await postgresTransaction(req).execute<BacklogRow>(sql`
      SELECT
        (SELECT count(*)::integer FROM outbox_events WHERE status = 'pending')
          AS outbox_pending,
        (SELECT count(*)::integer FROM outbox_events WHERE status = 'failed')
          AS outbox_failed,
        (
          SELECT count(*)::integer
          FROM notification_deliveries
          WHERE status = 'pending'
        ) AS notification_delivery_pending,
        (
          SELECT count(*)::integer
          FROM notification_deliveries
          WHERE status = 'failed'
        ) AS notification_delivery_failed
    `);
    const row = result.rows[0];

    if (!row) throw new Error("COMMERCE_QUEUE_BACKLOG_UNAVAILABLE");
    if (started) await commitTransaction(req);

    return {
      notificationDeliveryFailed: row.notification_delivery_failed,
      notificationDeliveryPending: row.notification_delivery_pending,
      outboxFailed: row.outbox_failed,
      outboxPending: row.outbox_pending,
    };
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export function commerceQueueBacklogLog(
  stage: "after-sms-delivery" | "before-sms-delivery" | "sms-disabled",
  commerceQueueBacklog: CommerceQueueBacklog,
) {
  return {
    commerceQueueBacklog,
    msg: "Commerce queue backlog snapshot",
    stage,
  };
}
