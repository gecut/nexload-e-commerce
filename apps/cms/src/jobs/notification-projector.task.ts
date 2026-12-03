import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { notificationOutboxEventSchema } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { postgresTransaction } from "../lib/postgres-transaction";
import {
  classifyNotificationEvent,
  notificationMessageFor,
} from "../modules/notifications/notification-projector";

const MAX_PROJECTION_ATTEMPTS = 10;
const PROJECTION_CLAIM_TIMEOUT_MS = 10 * 60_000;
const CLAIM_LIMIT = 50;

const NOTIFICATION_EVENT_TYPES = notificationOutboxEventSchema.options.map(
  (option) => option.shape.type.value
) satisfies NotificationOutboxEvent["type"][];

type NotificationProjectorTaskContract = {
  input: Record<string, never>
  output: {
    delivered: number
    failed: number
    scanned: number
  }
};

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

export async function claimNotificationEvents(
  req: PayloadRequest,
  workerId: string,
): Promise<number[]> {
  const started = await initTransaction(req);

  try {
    const claimed = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH candidates AS (
        SELECT id
        FROM outbox_events
        WHERE attempts < ${MAX_PROJECTION_ATTEMPTS}
          AND next_attempt_at <= now()
          AND type IN (${sql.join(
            NOTIFICATION_EVENT_TYPES.map((type) => sql`${type}`),
            sql`, `,
          )})
          AND (
            status IN ('pending', 'failed')
            OR (
              status = 'processing'
              AND claimed_at < ${new Date(
                Date.now() - PROJECTION_CLAIM_TIMEOUT_MS
              ).toISOString()}
            )
          )
        ORDER BY created_at
        FOR UPDATE SKIP LOCKED
        LIMIT ${CLAIM_LIMIT}
      )
      UPDATE outbox_events AS events
      SET
        attempts = events.attempts + 1,
        status = 'processing',
        claimed_at = now(),
        claimed_by = ${workerId},
        updated_at = now()
      FROM candidates
      WHERE events.id = candidates.id
      RETURNING events.id
    `);

    if (started) await commitTransaction(req);

    return claimed.rows.map((row) => row.id);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

async function markProjectionFailure(
  req: PayloadRequest,
  eventId: number,
  attempts: number,
  expectedOwner: string,
): Promise<boolean> {
  const terminal = attempts >= MAX_PROJECTION_ATTEMPTS;
  const started = await initTransaction(req);

  try {
    const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
      UPDATE outbox_events
      SET
        attempts = ${terminal ? MAX_PROJECTION_ATTEMPTS : attempts},
        claimed_at = NULL,
        claimed_by = NULL,
        last_error = 'NOTIFICATION_PROJECTION_FAILED',
        next_attempt_at = ${new Date(
          Date.now() + Math.min(3_600_000, 2 ** attempts * 1_000)
        ).toISOString()},
        status = 'failed',
        updated_at = now()
      WHERE id = ${eventId}
        AND status = 'processing'
        AND claimed_by = ${expectedOwner}
      RETURNING id
    `);

    if (started) await commitTransaction(req);

    return updated.rows.length === 1;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

async function markProjectionDelivered(
  req: PayloadRequest,
  eventId: number,
  expectedOwner: string,
): Promise<boolean> {
  const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
    UPDATE outbox_events
    SET
      claimed_at = NULL,
      claimed_by = NULL,
      delivered_at = now(),
      last_error = NULL,
      status = 'delivered',
      updated_at = now()
    WHERE id = ${eventId}
      AND status = 'processing'
      AND claimed_by = ${expectedOwner}
    RETURNING id
  `);

  return updated.rows.length === 1;
}

type ClassifiedNotificationItem = Extract<
  ReturnType<typeof classifyNotificationEvent>,
  { kind: "notification" }
>;

async function projectNotification(
  req: PayloadRequest,
  eventId: number,
  eventType: string,
  item: ClassifiedNotificationItem,
): Promise<void> {
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: item.orderId,
    overrideAccess: true,
    req,
  });
  const customerId = relationId(order.customer);
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: true,
    req,
  });
  const eventKey = `outbox:${eventId}`;
  const existingNotifications = await req.payload.find({
    collection: "notifications",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { eventKey: { equals: eventKey, }, },
  });
  const message = notificationMessageFor(
    item.type,
    item.orderId,
  );
  const notification = existingNotifications.docs[0] ?? await req.payload.create({
    collection: "notifications",
    data: {
      actionUrl: message.actionUrl,
      body: message.body,
      customer: customerId,
      eventKey,
      metadata: {
        outboxEventId: eventId,
        outboxEventType: eventType,
      },
      order: item.orderId,
      readAt: null,
      title: message.title,
      type: item.type,
    },
    overrideAccess: true,
    req,
  });
  const idempotencyKey = `outbox:${eventId}:sms`;
  const existingDeliveries = await req.payload.find({
    collection: "notification-deliveries",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { idempotencyKey: { equals: idempotencyKey, }, },
  });

  if (!existingDeliveries.docs[0]) {
    await req.payload.create({
      collection: "notification-deliveries",
      data: {
        attempts: 0,
        channel: "sms",
        idempotencyKey,
        nextAttemptAt: new Date().toISOString(),
        notification: notification.id,
        provider: "commerce-http",
        recipient: customer.phone,
        status: "pending",
      },
      overrideAccess: true,
      req,
    });
  }
}

export async function projectClaimedNotificationEvent(
  req: PayloadRequest,
  eventId: number,
  workerId: string,
): Promise<"delivered" | "failed" | "skipped"> {
  const started = await initTransaction(req);
  let attempts = 1;

  try {
    const event = await req.payload.findByID({
      collection: "outbox-events",
      depth: 0,
      id: eventId,
      overrideAccess: true,
      req,
    });
    attempts = event.attempts ?? 1;
    if (event.status !== "processing" || event.claimedBy !== workerId) {
      if (started) await commitTransaction(req);

      return "skipped";
    }
    const classification = classifyNotificationEvent(event.type, event.payload);

    await match(classification)
      .with({ kind: "invalid", }, async () => {
        throw new Error("NOTIFICATION_EVENT_INVALID");
      })
      .with({ kind: "ignored", }, async () => undefined)
      .with({ kind: "notification", }, async (item) =>
        projectNotification(req, event.id, event.type, item))
      .exhaustive();
    const finalized = await markProjectionDelivered(req, event.id, workerId);

    if (!finalized) {
      if (started) await killTransaction(req);

      return "skipped";
    }
    if (started) await commitTransaction(req);

    return "delivered";
  } catch (error) {
    if (started) await killTransaction(req);
    logCmsJobItemError(
      "projectNotifications",
      eventId,
      error,
      "CMS notification projection item failed",
    );

    return await markProjectionFailure(
      req,
      eventId,
      attempts,
      workerId,
    ) ? "failed" : "skipped";
  }
}

export const notificationProjectorTask: TaskConfig<NotificationProjectorTaskContract> = {
  slug: "projectNotifications",
  schedule: [{ cron: "* * * * *", queue: "commerce-notifications", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "projectNotifications",
    async () => {
      const workerId = randomUUID();
      const ids = await claimNotificationEvents(req, workerId);
      let delivered = 0;
      let failed = 0;

      for (const id of ids) {
        const result = await projectClaimedNotificationEvent(req, id, workerId);

        if (result === "delivered") delivered += 1;
        if (result === "failed") failed += 1;
      }

      return { output: { delivered, failed, scanned: ids.length, }, };
    },
  ),
  inputSchema: [],
  outputSchema: [
    { name: "delivered", type: "number", required: true, },
    { name: "failed", type: "number", required: true, },
    { name: "scanned", type: "number", required: true, }
  ],
};
