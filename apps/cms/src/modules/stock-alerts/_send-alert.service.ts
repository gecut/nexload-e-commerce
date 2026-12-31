import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { buildSmsTokens, isUnderSmsDailyLimit, type SmsRuntimeSettings } from "@/modules/sms";
import { currentCmsLogger, postgresTransaction } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";
import { enqueueSms } from "@nexload-sdk/sms/payload";

const RETRY_AFTER_MS = 60 * 60_000;

export type AlertCandidate = { id: number; variantId: number };

/** `skipped`: the row stays waiting, because the stock, the row or the limit of the phone says no. */
export type AlertResult = "sent" | "skipped";

/**
 * The alerts that can be sent now. Of each variant, as many as it has units, the longest waiting first. The first one
 * of every variant comes before the second one of any, so a large restock does not hold up the other variants.
 */
export async function findDueAlerts(req: PayloadRequest, now: Date, limit: number): Promise<AlertCandidate[]> {
  const { rows } = await withTransaction(req, () => postgresTransaction(req).execute<{ id: number; variant_id: number }>(sql`
    SELECT id, variant_id
    FROM (
      SELECT alert.id, alert.variant_id, alert.requested_at, variant.stock_quantity,
        row_number() OVER (PARTITION BY alert.variant_id ORDER BY alert.requested_at, alert.id) AS place
      FROM stock_alerts AS alert
      JOIN customers AS customer ON customer.id = alert.customer_id
      JOIN product_variants AS variant ON variant.id = alert.variant_id
      JOIN products AS product ON product.id = variant.product_id
      WHERE alert.status = 'waiting'
        AND (alert.next_attempt_at IS NULL OR alert.next_attempt_at <= ${now.toISOString()}::timestamptz)
        AND customer.status = 'active'
        AND variant.active
        AND variant.stock_quantity > 0
        AND product.status = 'published'
    ) AS due
    WHERE place <= stock_quantity
    ORDER BY place, requested_at, id
    LIMIT ${limit}
  `));

  return rows.map(({ id, variant_id: variantId }) => ({ id, variantId }));
}

/** Leaves the alert waiting and tries it again in an hour, so it neither blocks the queue nor runs every minute. */
export async function postponeAlert(req: PayloadRequest, alertId: number, now: Date): Promise<void> {
  await withTransaction(req, () => postgresTransaction(req).execute(sql`
    UPDATE stock_alerts
    SET next_attempt_at = ${new Date(now.getTime() + RETRY_AFTER_MS).toISOString()}::timestamptz, updated_at = now()
    WHERE id = ${alertId} AND status = 'waiting'
  `));
}

/** Locks the alert if it still waits. A row that somebody else holds, such as a cancellation, is left alone. */
async function lockWaitingAlert(req: PayloadRequest, alertId: number): Promise<string | null> {
  const { rows } = await postgresTransaction(req).execute<{ phone: string }>(sql`
    SELECT customer.phone
    FROM stock_alerts AS alert
    JOIN customers AS customer ON customer.id = alert.customer_id
    WHERE alert.id = ${alertId} AND alert.status = 'waiting' AND customer.status = 'active'
    FOR UPDATE OF alert SKIP LOCKED
  `);

  return rows[0]?.phone ?? null;
}

/** The names of a variant that still has more units than messages were sent for it in this run; null when it has not. */
async function readAvailableVariant(
  req: PayloadRequest,
  variantId: number,
  alreadySent: number,
): Promise<{ productTitle: string; variantTitle: string } | null> {
  const { rows } = await postgresTransaction(req).execute<{ product_title: string; variant_title: string }>(sql`
    SELECT product.title AS product_title, variant.title AS variant_title
    FROM product_variants AS variant
    JOIN products AS product ON product.id = variant.product_id
    WHERE variant.id = ${variantId}
      AND variant.active
      AND variant.stock_quantity > ${alreadySent}
      AND product.status = 'published'
  `);
  const row = rows[0];

  return row ? { productTitle: row.product_title, variantTitle: row.variant_title } : null;
}

/** Login codes share the counter of a phone, so an alert goes out only while half of the daily limit is unused. */
function hasRoomForAlert(req: PayloadRequest, settings: SmsRuntimeSettings, phone: string, now: Date): Promise<boolean> {
  // With a limit of one there is no half; without this an alert would be offered and never sent.
  const dailyLimitPerPhone = Math.max(1, Math.floor(settings.dailyLimitPerPhone / 2));

  return isUnderSmsDailyLimit(req, { ...settings, dailyLimitPerPhone }, phone, {
    exemptAdminPhones: false,
    now,
    overrideAccess: true,
  });
}

/**
 * Sends one alert in one transaction: lock the row, look at the limit, read the stock again, queue the SMS, mark the
 * row. The status under the lock is what prevents a second message, so the row needs no idempotency key.
 */
export async function sendAlert(
  req: PayloadRequest,
  { id, variantId }: AlertCandidate,
  { alreadySent, now, settings }: { alreadySent: number; now: Date; settings: SmsRuntimeSettings },
): Promise<AlertResult> {
  return withTransaction(req, async () => {
    const phone = await lockWaitingAlert(req, id);

    if (phone === null) return "skipped";
    if (!await hasRoomForAlert(req, settings, phone, now)) {
      await postponeAlert(req, id, now);

      return "skipped";
    }
    // Last, because a queued SMS cannot be taken back.
    const names = await readAvailableVariant(req, variantId, alreadySent);

    if (!names) return "skipped";
    const { queued } = await enqueueSms(req, {
      template: "back-in-stock",
      to: phone,
      tokens: buildSmsTokens({ ...names, key: "back-in-stock" }) as { token: string; token10: string; token20: string },
    });

    if (!queued) {
      currentCmsLogger("stock-alerts").warn(
        { alertId: id, event: "stock_alert.message.invalid_receptor", outcome: "failure" },
        "Stock alert not queued: the phone of the customer is not a valid mobile number",
      );
      await postponeAlert(req, id, now);

      return "skipped";
    }
    await postgresTransaction(req).execute(sql`
      UPDATE stock_alerts
      SET status = 'notified', notified_at = ${now.toISOString()}::timestamptz, next_attempt_at = NULL, updated_at = now()
      WHERE id = ${id}
    `);

    return "sent";
  });
}
