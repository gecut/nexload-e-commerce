import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import {
  notificationDeliveryEntity,
  planNotificationDeliveryRetry,
} from "@repo/schema";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { postgresTransaction } from "@/shared/lib";

import type { NotificationDelivery } from "../../generated/payload-types";

type SqlFragment = ReturnType<typeof sql>;

/**
 * Updates one claimed delivery in its own transaction and releases the claim. The update applies only while
 * the row is still `processing` and claimed by `expectedOwner`; it answers whether it did.
 */
async function withClaimedUpdate(
  req: PayloadRequest,
  deliveryId: number,
  expectedOwner: string,
  set: SqlFragment,
): Promise<boolean> {
  const started = await initTransaction(req);

  try {
    const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
      UPDATE notification_deliveries
      SET
        ${set},
        claimed_at = NULL,
        claimed_by = NULL,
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

export async function updateDeliveryRetry(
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
  const set = match(decision)
    .with({ disposition: "retry", }, ({ nextAttemptAt, }) => sql`
      failed_at = NULL,
      last_error = ${lastError},
      next_attempt_at = ${nextAttemptAt},
      status = 'pending'
    `)
    .with(
      { disposition: "terminal-failure", },
      { disposition: "uncertain", },
      ({ failedAt, status, }) => sql`
        failed_at = ${failedAt},
        last_error = ${lastError},
        status = ${status}::enum_notification_deliveries_status
      `
    )
    .exhaustive();

  return withClaimedUpdate(req, delivery.id, expectedOwner, set);
}

export async function markSmsDeliverySent(
  req: PayloadRequest,
  deliveryId: number,
  expectedOwner: string,
  providerReference: string,
): Promise<boolean> {
  return withClaimedUpdate(req, deliveryId, expectedOwner, sql`
    failed_at = NULL,
    last_error = NULL,
    provider_reference = ${providerReference.slice(0, 500)},
    provider_status = NULL,
    sent_at = now(),
    status = 'sent'
  `);
}

/** Ends a claimed delivery without a retry: it is never sent again. */
export async function markSmsDeliveryFinal(
  req: PayloadRequest,
  deliveryId: number,
  expectedOwner: string,
  final: { lastError: string; providerStatus: string | null; status: "failed" | "uncertain" },
): Promise<boolean> {
  return withClaimedUpdate(req, deliveryId, expectedOwner, sql`
    failed_at = now(),
    last_error = ${final.lastError},
    provider_status = ${final.providerStatus},
    status = ${final.status}::enum_notification_deliveries_status
  `);
}
