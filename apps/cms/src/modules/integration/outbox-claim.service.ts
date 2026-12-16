import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { postgresTransaction } from "@/shared/lib";

type ClaimOutboxOptions = {
  claimTimeoutMs: number
  limit: number
  maxAttempts: number
  types: readonly string[]
  workerId: string
};

type MarkOutboxFailedOptions = {
  attempts: number
  errorCode: string
  maxAttempts: number
  workerId: string
};

/**
 * Claims up to `limit` due `outbox-events` rows of `types` for `workerId`.
 * A row is due when it is `pending` or `failed`, or `processing` with a claim
 * older than `claimTimeoutMs`. Claiming adds one attempt. Rows locked by
 * another worker are skipped (`FOR UPDATE SKIP LOCKED`).
 *
 * Opens its own transaction and commits it before returning, so the claim is
 * visible to other workers. If `req` already holds a transaction, it runs in
 * that one and leaves the commit to the caller.
 */
export async function claimOutboxEvents(
  req: PayloadRequest,
  options: ClaimOutboxOptions,
): Promise<number[]> {
  const started = await initTransaction(req);

  try {
    const claimed = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH candidates AS (
        SELECT id
        FROM outbox_events
        WHERE attempts < ${options.maxAttempts}
          AND next_attempt_at <= now()
          AND type IN (${sql.join(
            options.types.map((type) => sql`${type}`),
            sql`, `,
          )})
          AND (
            status IN ('pending', 'failed')
            OR (
              status = 'processing'
              AND claimed_at < ${new Date(
                Date.now() - options.claimTimeoutMs
              ).toISOString()}
            )
          )
        ORDER BY created_at
        FOR UPDATE SKIP LOCKED
        LIMIT ${options.limit}
      )
      UPDATE outbox_events AS events
      SET
        attempts = events.attempts + 1,
        status = 'processing',
        claimed_at = now(),
        claimed_by = ${options.workerId},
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

/**
 * Marks a claimed row `delivered`, only while `workerId` still owns the claim.
 * Returns `false` when the row is no longer this worker's.
 *
 * Runs inside the caller's transaction and never opens, commits or kills one:
 * the caller commits the delivery together with the work it did for the event,
 * or kills both.
 */
export async function markOutboxDelivered(
  req: PayloadRequest,
  eventId: number,
  workerId: string,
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
      AND claimed_by = ${workerId}
    RETURNING id
  `);

  return updated.rows.length === 1;
}

/**
 * Releases a claimed row as `failed` with `errorCode`, only while `workerId`
 * still owns the claim. The next attempt waits
 * `min(3_600_000, 2 ** attempts * 1_000)` ms. At `maxAttempts` the attempt
 * count is capped, so the row is never claimed again.
 * Returns `false` when the row is no longer this worker's.
 *
 * Opens its own transaction and commits it before returning; call it after the
 * failed work's transaction was killed. If `req` already holds a transaction,
 * it runs in that one and leaves the commit to the caller.
 */
export async function markOutboxFailed(
  req: PayloadRequest,
  eventId: number,
  options: MarkOutboxFailedOptions,
): Promise<boolean> {
  const terminal = options.attempts >= options.maxAttempts;
  const started = await initTransaction(req);

  try {
    const updated = await postgresTransaction(req).execute<{ id: number }>(sql`
      UPDATE outbox_events
      SET
        attempts = ${terminal ? options.maxAttempts : options.attempts},
        claimed_at = NULL,
        claimed_by = NULL,
        last_error = ${options.errorCode},
        next_attempt_at = ${new Date(
          Date.now() + Math.min(3_600_000, 2 ** options.attempts * 1_000)
        ).toISOString()},
        status = 'failed',
        updated_at = now()
      WHERE id = ${eventId}
        AND status = 'processing'
        AND claimed_by = ${options.workerId}
      RETURNING id
    `);

    if (started) await commitTransaction(req);

    return updated.rows.length === 1;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}
