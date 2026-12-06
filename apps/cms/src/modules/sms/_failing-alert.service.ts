import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { currentCmsLogger, postgresTransaction } from "@/shared/lib";

import { createSmsDelivery } from "./delivery.service";
import { resolveSmsSend, type SmsRuntimeSettings } from "./settings.service";

export const SMS_FAILING_THRESHOLD = 5;
export const SMS_FAILING_WINDOW_MS = 15 * 60_000;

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
      await createSmsDelivery(req, {
        data: { failedCount, key: "admin-sms-failing", },
        idempotencyKey,
        nextAttemptAt: now,
        notification: null,
        recipient: phone,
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
