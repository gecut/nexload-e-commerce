import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { notificationOutboxEventSchema } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import {
  type EventContext,
  notificationCopy,
  planEventMessages,
  type PlannedMessage,
} from "../modules/notifications/notification-projector";
import { createSmsDelivery } from "../modules/sms/create-sms-delivery";
import { readSmsSettings, resolveSmsSend, type SmsRuntimeSettings } from "../modules/sms/sms-settings";
import {
  logCmsJobItemError,
  withCmsJob,
} from "../shared/lib/job-logging.service";
import { postgresTransaction } from "../shared/lib/postgres-transaction.service";
import { relationId } from "../shared/lib/relation-id.util";

const MAX_PROJECTION_ATTEMPTS = 10;
const PROJECTION_CLAIM_TIMEOUT_MS = 10 * 60_000;
const CLAIM_LIMIT = 50;
const INQUIRY_ALERT_WINDOW_MS = 60 * 60_000;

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

function numericOrderId(value: string | number): number {
  const orderId = typeof value === "number" ? value : Number(value);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    throw new Error("NOTIFICATION_ORDER_ID_INVALID");
  }

  return orderId;
}

async function orderContext(
  req: PayloadRequest,
  rawOrderId: string | number,
): Promise<NonNullable<EventContext["order"]>> {
  const orderId = numericOrderId(rawOrderId);
  const order = await req.payload.findByID({
    collection: "orders",
    depth: 0,
    id: orderId,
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
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
    req,
    where: { order: { equals: orderId, }, },
  });

  return {
    carrier: order.shippingMethodSnapshot.title,
    customerId,
    customerPhone: customer.phone,
    finalAmount: order.finalAmount,
    id: order.id,
    number: order.number,
    trackingCode: order.trackingCode ?? null,
    wasPaid: (payments.docs[0]?.paidAmount ?? 0) > 0,
  };
}

async function eventContext(
  req: PayloadRequest,
  event: NotificationOutboxEvent,
  settings: SmsRuntimeSettings,
): Promise<EventContext> {
  const base: EventContext = { adminPhones: settings.adminPhones, };

  return match(event)
    .with({ type: "inquiry.submitted", }, async ({ payload, }) => {
      const inquiry = await req.payload.findByID({
        collection: "inquiries",
        depth: 0,
        id: payload.inquiryId,
        overrideAccess: true,
        req,
      });

      return { ...base, inquiry: { fullName: inquiry.fullName, }, };
    })
    .with({ type: "refund.opened", }, { type: "refund.settled", }, async ({ payload, }) => ({
      ...base,
      order: await orderContext(req, payload.orderId),
      refund: { amount: payload.amount, },
    }))
    .with(
      { type: "order.cancelled", },
      { type: "order.delivered", },
      { type: "order.expired", },
      { type: "order.placed", },
      { type: "order.processing", },
      { type: "order.shipped", },
      { type: "payment.rejected", },
      { type: "payment.verified", },
      async ({ payload, }) => ({ ...base, order: await orderContext(req, payload.orderId), })
    )
    .exhaustive();
}

async function ensureDelivery(
  req: PayloadRequest,
  idempotencyKey: string,
  message: PlannedMessage,
  notificationId: number | null,
): Promise<void> {
  const existing = await req.payload.find({
    collection: "notification-deliveries",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { idempotencyKey: { equals: idempotencyKey, }, },
  });

  if (existing.docs[0]) return;
  await createSmsDelivery(req, {
    data: message.sms,
    idempotencyKey,
    nextAttemptAt: new Date(),
    notification: notificationId,
    recipient: message.recipient,
  });
}

async function ensureCustomerNotification(
  req: PayloadRequest,
  eventId: number,
  eventType: string,
  message: Extract<PlannedMessage, { audience: "customer" }>,
  order: { id: number; number: string },
): Promise<number> {
  const eventKey = `outbox:${eventId}`;
  const existing = await req.payload.find({
    collection: "notifications",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    req,
    where: { eventKey: { equals: eventKey, }, },
  });

  if (existing.docs[0]) return existing.docs[0].id;
  const copy = notificationCopy(message.notificationType, order);
  const created = await req.payload.create({
    collection: "notifications",
    data: {
      actionUrl: copy.actionUrl,
      body: copy.body,
      customer: message.customerId,
      eventKey,
      metadata: {
        outboxEventId: eventId,
        outboxEventType: eventType,
      },
      order: message.orderId,
      readAt: null,
      routeKey: copy.routeKey,
      title: copy.title,
      type: message.notificationType,
    },
    overrideAccess: true,
    req,
  });

  return created.id;
}

/**
 * A new-inquiry alert goes to each admin phone at most once per hour, so public inquiries cannot flood admin
 * phones; later inquiries in the same hour stay visible in the admin panel.
 */
function adminDeliveryKey(eventId: number, admin: PlannedMessage, now: Date): string {
  return admin.sms.key === "admin-new-inquiry"
    ? `inquiry-alert:${Math.floor(now.getTime() / INQUIRY_ALERT_WINDOW_MS)}:${admin.recipient}`
    : `outbox:${eventId}:sms:admin:${admin.recipient}`;
}

async function projectEvent(
  req: PayloadRequest,
  eventId: number,
  event: NotificationOutboxEvent,
  now: Date,
): Promise<void> {
  const settings = await readSmsSettings(req);
  const context = await eventContext(req, event, settings);

  for (const message of planEventMessages(event, context)) {
    const sends = resolveSmsSend(settings, message.sms.key).send;

    await match(message)
      .with({ audience: "customer", }, async (customer) => {
        const order = context.order;

        if (!order) throw new Error("NOTIFICATION_CONTEXT_MISSING");
        const notificationId = await ensureCustomerNotification(req, eventId, event.type, customer, order);

        if (sends) await ensureDelivery(req, `outbox:${eventId}:sms:customer`, customer, notificationId);
      })
      .with({ audience: "admin", }, async (admin) => {
        if (sends) await ensureDelivery(req, adminDeliveryKey(eventId, admin, now), admin, null);
      })
      .exhaustive();
  }
}

export async function projectClaimedNotificationEvent(
  req: PayloadRequest,
  eventId: number,
  workerId: string,
  now = new Date(),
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
    const parsed = notificationOutboxEventSchema.safeParse({ payload: event.payload, type: event.type, });

    if (!parsed.success) throw new Error("NOTIFICATION_EVENT_INVALID");
    await projectEvent(req, event.id, parsed.data, now);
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
