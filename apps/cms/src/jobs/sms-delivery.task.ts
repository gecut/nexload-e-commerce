import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import {
  DEFAULT_NOTIFICATION_DELIVERY_RETRY_POLICY,
  notificationDeliveryEntity,
  planNotificationDeliveryRetry,
} from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";
import { z } from "zod";

import type { NotificationDelivery } from "../generated/payload-types";

import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import { currentCmsLogger, writeCmsTrace } from "../lib/logging";
import { postgresTransaction } from "../lib/postgres-transaction";
import { countSmsToPhoneSince } from "../modules/sms/count-sms-to-phone";
import { sendPreparedSms } from "../modules/sms/send-sms";
import { deliveryOutcome } from "../modules/sms/sms-delivery-outcome";
import { readSmsSettings, resolveSmsSend, type SmsRuntimeSettings } from "../modules/sms/sms-settings";
import { buildSmsTokens } from "../modules/sms/sms-tokens";
import {
  commerceQueueBacklogLog,
  readCommerceQueueBacklog,
} from "./commerce-queue-backlog";

const CLAIM_LIMIT = 50;
const DAY_MS = 24 * 60 * 60_000;
export const SMS_FAILING_THRESHOLD = 5;
export const SMS_FAILING_WINDOW_MS = 900_000;

const storedTokensSchema = z.object({
  token: z.string().min(1),
  token10: z.string().min(1).optional(),
  token2: z.string().min(1).optional(),
  token20: z.string().min(1).optional(),
  token3: z.string().min(1).optional(),
});

type SmsDeliveryTaskContract = {
  input: Record<string, never>
  output: {
    failed: number
    scanned: number
    sent: number
  }
};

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
  providerReference: string,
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
        provider_reference = ${providerReference.slice(0, 500)},
        provider_status = NULL,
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

/** Ends a claimed delivery without a retry: it is never sent again. */
async function markSmsDeliveryFinal(
  req: PayloadRequest,
  deliveryId: number,
  expectedOwner: string,
  final: { lastError: string; providerStatus: string | null; status: "failed" | "uncertain" },
): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
      UPDATE notification_deliveries
      SET
        claimed_at = NULL,
        claimed_by = NULL,
        failed_at = now(),
        last_error = ${final.lastError},
        provider_status = ${final.providerStatus},
        status = ${final.status}::enum_notification_deliveries_status,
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

async function underDailyLimit(
  req: PayloadRequest,
  settings: SmsRuntimeSettings,
  recipient: string,
  now: Date,
): Promise<boolean> {
  if (settings.adminPhones.includes(recipient)) return true;
  const sentToday = await countSmsToPhoneSince(
    req,
    recipient,
    new Date(now.getTime() - DAY_MS),
    { overrideAccess: true, },
  );

  return sentToday < settings.dailyLimitPerPhone;
}

/**
 * Ends a delivery whose provider call already happened as `uncertain`, so no later run sends it again.
 * When even this write fails, the row stays claimed and the stale-claim recovery records it as `uncertain`.
 */
async function endUncertainAfterProviderCall(
  req: PayloadRequest,
  deliveryId: number,
  workerId: string,
): Promise<"failed" | "skipped"> {
  try {
    return await markSmsDeliveryFinal(req, deliveryId, workerId, {
      lastError: "SMS_DELIVERY_UNCERTAIN",
      providerStatus: null,
      status: "uncertain",
    }) ? "failed" : "skipped";
  } catch (error) {
    logCmsJobItemError(
      "deliverNotificationsSms",
      deliveryId,
      error,
      "CMS SMS delivery left claimed for stale-claim recovery",
    );

    return "failed";
  }
}

/** Sends one claimed delivery with its stored template key and tokens, then records the outcome. */
export async function processClaimedSmsDelivery(
  req: PayloadRequest,
  deliveryId: number,
  workerId: string,
  settings: SmsRuntimeSettings,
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
  const finalFailure = async (lastError: string) => await markSmsDeliveryFinal(
    req,
    delivery.id,
    workerId,
    { lastError, providerStatus: null, status: "failed", },
  ) ? "failed" : "skipped";
  // Set before the request leaves: once the provider may have answered, the row is never sent again.
  const provider = { called: false, };
  const trackedFetch = ((...args: Parameters<typeof fetch>) => {
    provider.called = true;

    return fetchImplementation(...args);
  }) as typeof fetch;

  try {
    // A row created before the stored template key existed cannot be rebuilt.
    if (delivery.templateKey == null) return await finalFailure("SMS_LEGACY_DELIVERY");
    const tokens = storedTokensSchema.safeParse(delivery.tokens);

    if (!tokens.success) return await finalFailure("SMS_TOKENS_INVALID");
    if (!await underDailyLimit(req, settings, delivery.recipient, new Date())) {
      return await finalFailure("SMS_DAILY_LIMIT");
    }
    const result = await sendPreparedSms(settings, {
      key: delivery.templateKey,
      recipient: delivery.recipient,
      tokens: tokens.data,
    }, trackedFetch);
    const outcome = deliveryOutcome(result);

    return await match(outcome.next)
      .with("sent", async () => await markSmsDeliverySent(
        req,
        delivery.id,
        workerId,
        result.kind === "sent" ? result.messageId : "",
      ) ? "sent" as const : "skipped" as const)
      .with("failed", "uncertain", async (status) => await markSmsDeliveryFinal(req, delivery.id, workerId, {
        lastError: outcome.lastError ?? "SMS_DELIVERY_FAILED",
        providerStatus: outcome.providerStatus,
        status,
      }) ? "failed" as const : "skipped" as const)
      .with("retry", async () => await updateDeliveryRetry(
        req,
        delivery,
        workerId,
        "attempt-failed",
        outcome.lastError ?? "SMS_DELIVERY_FAILED",
      ) ? "failed" as const : "skipped" as const)
      .exhaustive();
  } catch (error) {
    logCmsJobItemError(
      "deliverNotificationsSms",
      deliveryId,
      error,
      "CMS SMS delivery item failed",
    );
    if (provider.called) return await endUncertainAfterProviderCall(req, delivery.id, workerId);
    const safeError = error instanceof Error && /^SMS_[A-Z0-9_]+$/u.test(error.message)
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

/**
 * Queues one `admin-sms-failing` message per admin phone when recent deliveries keep failing.
 * The idempotency key holds the 15-minute bucket, so one alert goes out per window.
 */
export async function raiseSmsFailingAlert(
  req: PayloadRequest,
  settings: SmsRuntimeSettings,
  now = new Date(),
): Promise<number> {
  // Same gate as the projector: no row is queued for a message that would not be sent.
  if (!resolveSmsSend(settings, "admin-sms-failing").send) return 0;
  const started = await initTransaction(req);

  try {
    const since = new Date(now.getTime() - SMS_FAILING_WINDOW_MS).toISOString();
    const failing = await postgresTransaction(req).execute<{ count: number }>(sql`
      SELECT count(*)::integer AS count
      FROM notification_deliveries
      WHERE status IN ('failed', 'uncertain')
        AND template_key <> 'admin-sms-failing'
        AND updated_at > ${since}
    `);
    const failedCount = failing.rows[0]?.count ?? 0;

    if (failedCount < SMS_FAILING_THRESHOLD) {
      if (started) await commitTransaction(req);

      return 0;
    }
    const bucket = Math.floor(now.getTime() / SMS_FAILING_WINDOW_MS);
    let queued = 0;

    for (const phone of settings.adminPhones) {
      const idempotencyKey = `sms-failing:${bucket}:${phone}`;
      const existing = await req.payload.count({
        collection: "notification-deliveries",
        overrideAccess: true,
        req,
        where: { idempotencyKey: { equals: idempotencyKey, }, },
      });

      if (existing.totalDocs > 0) continue;
      await req.payload.create({
        collection: "notification-deliveries",
        data: {
          attempts: 0,
          channel: "sms",
          idempotencyKey,
          nextAttemptAt: now.toISOString(),
          notification: null,
          provider: "kavenegar",
          recipient: phone,
          status: "pending",
          templateKey: "admin-sms-failing",
          tokens: buildSmsTokens({ failedCount, key: "admin-sms-failing", }),
        },
        overrideAccess: true,
        req,
      });
      queued += 1;
    }
    if (started) await commitTransaction(req);
    if (queued > 0) {
      currentCmsLogger("sms-delivery").warn(
        { event: "sms.failing_alert.queued", failedCount, outcome: "failure", queued, },
        "SMS failing alert queued",
      );
    }

    return queued;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

export const smsDeliveryTask: TaskConfig<SmsDeliveryTaskContract> = {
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
