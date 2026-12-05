import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import {
  DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY,
  notificationDeliveryEntity,
  notificationTypeSchema,
  planNotificationDeliveryRetry,
} from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import type { Notification, NotificationDelivery } from "../generated/payload-types";

import { cmsEnv } from "../lib/env";
import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { writeCmsTrace } from "../lib/logging";
import { postgresTransaction } from "../lib/postgres-transaction";
import {
  commerceQueueBacklogLog,
  readCommerceQueueBacklog,
} from "./commerce-queue-backlog";
import { sendSmsDelivery } from "./sms-delivery";

const CLAIM_LIMIT = 50;

type SmsDeliveryTaskContract = {
  input: Record<string, never>
  output: {
    failed: number
    scanned: number
    sent: number
  }
};

function relationId(value: number | { id: number }): number {
  return typeof value === "number" ? value : value.id;
}

// Throwaway copy of the old message lookup; phase 08 task 7 replaces this job and deletes it.
function legacySmsMessage(type: string, orderId: number) {
  return { smsTemplate: type, smsVariables: { orderId: String(orderId), }, };
}

async function updateDeliveryRetry(
  req: PayloadRequest,
  delivery: Pick<NotificationDelivery, "attempts" | "claimedAt" | "id">,
  expectedOwner: string,
  failure: "attempt-failed" | "stale-claim",
  lastError: string,
  now = new Date().toISOString(),
): Promise<boolean> {
  const attempts = notificationDeliveryEntity.fields.attempts.schema.parse(
    delivery.attempts
  );
  const decision = planNotificationDeliveryRetry({
    attempts,
    claimedAt: delivery.claimedAt ?? null,
    failure,
    now,
  });

  if (decision.disposition === "unchanged") return true;
  const started = await initTransaction(req);

  try {
    const updated = await match(decision)
      .with({ disposition: "retry", }, ({ nextAttemptAt, }) => postgresTransaction(req).execute<{ id: number }>(sql`
        UPDATE notification_deliveries
        SET
          claimed_at = NULL,
          claimed_by = NULL,
          failed_at = NULL,
          last_error = ${lastError},
          next_attempt_at = ${nextAttemptAt},
          status = 'pending',
          updated_at = now()
        WHERE id = ${delivery.id}
          AND status = 'processing'
          AND claimed_by = ${expectedOwner}
        RETURNING id
      `))
      .with(
        { disposition: "terminal-failure", },
        { disposition: "uncertain", },
        ({ failedAt, status, }) => postgresTransaction(req).execute<{ id: number }>(sql`
          UPDATE notification_deliveries
          SET
            claimed_at = NULL,
            claimed_by = NULL,
            failed_at = ${failedAt},
            last_error = ${lastError},
            status = ${status}::enum_notification_deliveries_status,
            updated_at = now()
          WHERE id = ${delivery.id}
            AND status = 'processing'
            AND claimed_by = ${expectedOwner}
          RETURNING id
        `)
      )
      .exhaustive();

    if (started) await commitTransaction(req);

    return updated.rows.length === 1;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

async function markSmsDeliverySent(
  req: PayloadRequest,
  deliveryId: number,
  expectedOwner: string,
  providerReference: string | null,
): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
      UPDATE notification_deliveries
      SET
        claimed_at = NULL,
        claimed_by = NULL,
        failed_at = NULL,
        last_error = NULL,
        provider_reference = ${providerReference},
        sent_at = now(),
        status = 'sent',
        updated_at = now()
      WHERE id = ${deliveryId}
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

export async function recoverStaleSmsDeliveries(
  req: PayloadRequest,
  now = new Date(),
): Promise<number> {
  const started = await initTransaction(req);

  try {
    const staleBefore = new Date(
      now.getTime() - DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY.staleClaimAfterMs
    );
    const stale = await postgresTransaction(req).execute<{
      attempts: number
      claimed_at: Date | string
      claimed_by: string
      id: number
    }>(sql`
      SELECT id, attempts::integer AS attempts, claimed_at, claimed_by
      FROM notification_deliveries
      WHERE status = 'processing'
        AND claimed_at <= ${staleBefore.toISOString()}
      ORDER BY claimed_at
      FOR UPDATE SKIP LOCKED
      LIMIT ${CLAIM_LIMIT}
    `);

    for (const delivery of stale.rows) {
      await updateDeliveryRetry(req, {
        attempts: delivery.attempts,
        claimedAt: new Date(delivery.claimed_at).toISOString(),
        id: delivery.id,
      }, delivery.claimed_by, "stale-claim", "SMS_DELIVERY_STALE_CLAIM", now.toISOString());
    }
    if (started) await commitTransaction(req);

    return stale.rows.length;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export async function claimSmsDeliveries(
  req: PayloadRequest,
  workerId: string,
): Promise<number[]> {
  await recoverStaleSmsDeliveries(req);
  const started = await initTransaction(req);

  try {
    const claimed = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH candidates AS (
        SELECT id
        FROM notification_deliveries
        WHERE status = 'pending'
          AND attempts < ${DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY.maxAttempts}
          AND next_attempt_at <= now()
        ORDER BY created_at
        FOR UPDATE SKIP LOCKED
        LIMIT ${CLAIM_LIMIT}
      )
      UPDATE notification_deliveries AS deliveries
      SET
        attempts = deliveries.attempts + 1,
        status = 'processing',
        claimed_at = now(),
        claimed_by = ${workerId},
        updated_at = now()
      FROM candidates
      WHERE deliveries.id = candidates.id
      RETURNING deliveries.id
    `);

    if (started) await commitTransaction(req);

    return claimed.rows.map((row) => row.id);
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

function deliveryNotification(
  notification: Notification | number,
): number {
  return typeof notification === "number" ? notification : notification.id;
}

function logQueueBacklog (
  stage: "after-sms-delivery" | "before-sms-delivery" | "sms-disabled",
  backlog: Awaited<ReturnType<typeof readCommerceQueueBacklog>>,
): void {
  const { msg, ...fields } = commerceQueueBacklogLog(stage, backlog);
  writeCmsTrace(
    {
      ...fields,
      component: "queue",
      durationMs: 0,
      event: "cms.queue.backlog",
    },
    msg,
  );
}

export async function processClaimedSmsDelivery(
  req: PayloadRequest,
  deliveryId: number,
  workerId: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<"failed" | "sent" | "skipped"> {
  const delivery = await req.payload.findByID({
    collection: "notification-deliveries",
    depth: 0,
    id: deliveryId,
    overrideAccess: true,
    req,
  });

  if (delivery.status !== "processing" || delivery.claimedBy !== workerId) {
    return "skipped";
  }
  try {
    if (delivery.notification == null) throw new Error("SMS_NOTIFICATION_MISSING");
    const notification = await req.payload.findByID({
      collection: "notifications",
      depth: 0,
      id: deliveryNotification(delivery.notification),
      overrideAccess: true,
      req,
    });

    if (!notification.order) throw new Error("SMS_NOTIFICATION_ORDER_MISSING");
    const orderId = relationId(notification.order);
    const message = legacySmsMessage(
      notificationTypeSchema.parse(notification.type),
      orderId,
    );
    const result = await sendSmsDelivery({
      authorization: cmsEnv.commerceSmsDeliveryAuthorization,
      idempotencyKey: delivery.idempotencyKey,
      phone: delivery.recipient,
      template: message.smsTemplate,
      url: cmsEnv.commerceSmsDeliveryUrl,
      variables: message.smsVariables,
    }, fetchImplementation);

    return await markSmsDeliverySent(
      req,
      delivery.id,
      workerId,
      result.providerReference,
    ) ? "sent" : "skipped";
  } catch (error) {
    logCmsJobItemError(
      "deliverNotificationsSms",
      deliveryId,
      error,
      "CMS SMS delivery item failed",
    );
    const safeError = error instanceof Error
      && /^SMS_(?:DELIVERY|NOTIFICATION)_[A-Z0-9_]+$/u.test(error.message)
      ? error.message.slice(0, 2_000)
      : "SMS_DELIVERY_FAILED";

    return await updateDeliveryRetry(
      req,
      delivery,
      workerId,
      "attempt-failed",
      safeError,
    ) ? "failed" : "skipped";
  }
}

export const smsDeliveryTask: TaskConfig<SmsDeliveryTaskContract> = {
  slug: "deliverNotificationsSms",
  schedule: [{ cron: "* * * * *", queue: "commerce-notifications-sms", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "deliverNotificationsSms",
    async () => {
      const backlogBeforeDelivery = await readCommerceQueueBacklog(req);

      if (!cmsEnv.commerceSmsEnabled) {
        logQueueBacklog(
          "sms-disabled",
          backlogBeforeDelivery,
        );

        return { output: { failed: 0, scanned: 0, sent: 0, }, };
      }
      logQueueBacklog(
        "before-sms-delivery",
        backlogBeforeDelivery,
      );
      const workerId = randomUUID();
      const ids = await claimSmsDeliveries(req, workerId);
      let sent = 0;
      let failed = 0;

      for (const id of ids) {
        const result = await processClaimedSmsDelivery(req, id, workerId);

        if (result === "sent") sent += 1;
        if (result === "failed") failed += 1;
      }
      logQueueBacklog(
        "after-sms-delivery",
        await readCommerceQueueBacklog(req),
      );

      return { output: { failed, scanned: ids.length, sent, }, };
    },
  ),
  inputSchema: [],
  outputSchema: [
    { name: "failed", type: "number", required: true, },
    { name: "scanned", type: "number", required: true, },
    { name: "sent", type: "number", required: true, }
  ],
};
