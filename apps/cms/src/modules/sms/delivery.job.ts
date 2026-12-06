import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY } from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import {
  postgresTransaction,
  withCmsJob,
  writeCmsTrace,
} from "@/shared/lib";

import { processClaimedSmsDelivery } from "./_delivery-send.service";
import { updateDeliveryRetry } from "./_delivery-state.service";
import { raiseSmsFailingAlert } from "./_failing-alert.service";
import {
  commerceQueueBacklogLog,
  readCommerceQueueBacklog,
} from "./_queue-backlog.service";
import { readSmsSettings } from "./settings.service";

const CLAIM_LIMIT = 50;

type SmsDeliveryTaskContract = {
  input: Record<string, never>
  output: {
    failed: number
    scanned: number
    sent: number
  }
};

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

function logQueueBacklog (
  stage: "after-sms-delivery" | "before-sms-delivery",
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

export const smsDeliveryJob: TaskConfig<SmsDeliveryTaskContract> = {
  slug: "deliverNotificationsSms",
  schedule: [{ cron: "* * * * *", queue: "commerce-notifications-sms", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "deliverNotificationsSms",
    async () => {
      logQueueBacklog(
        "before-sms-delivery",
        await readCommerceQueueBacklog(req),
      );
      // Read once per run; a disabled master switch ends each pending row as SMS_SKIPPED_DISABLED.
      const settings = await readSmsSettings(req);
      const workerId = randomUUID();
      const ids = await claimSmsDeliveries(req, workerId);
      let sent = 0;
      let failed = 0;

      for (const id of ids) {
        const result = await processClaimedSmsDelivery(req, id, workerId, settings);

        if (result === "sent") sent += 1;
        if (result === "failed") failed += 1;
      }
      await raiseSmsFailingAlert(req, settings);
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
