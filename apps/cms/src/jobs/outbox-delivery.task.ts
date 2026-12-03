import type { PayloadRequest, TaskConfig } from "payload";

import { createHmac, randomUUID } from "node:crypto";

import { sql } from "@payloadcms/db-postgres";
import { outboxEventSchema } from "@repo/contracts/cms";
import { TRACE_HEADER } from "@repo/observability";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import { match } from "ts-pattern";

import { cmsEnv } from "../lib/env";
import {
  logCmsJobItemError,
  withCmsJob,
} from "../lib/job-logging";
import {
  currentCmsTraceId,
  writeCmsError,
  writeCmsTrace,
} from "../lib/logging";
import { postgresTransaction } from "../lib/postgres-transaction";

const MAX_ATTEMPTS = 10;
const CLAIM_TIMEOUT_MS = 10 * 60_000;

export function classifyOutboxDelivery(type: unknown, payload: unknown) {
  const parsed = outboxEventSchema.safeParse({ payload, type, });

  if (!parsed.success) return { kind: "invalid" as const, };
  if (parsed.data.type !== "cache.invalidate") {
    return { kind: "internal" as const, };
  }

  return { kind: "cache-invalidation" as const, payload: parsed.data.payload, };
}

type OutboxTaskContract = {
  input: Record<string, never>
  output: {
    delivered: number
    failed: number
    scanned: number
  }
};

export function createInvalidationHeaders(
  body: string,
  timestamp = String(Math.floor(Date.now() / 1_000)),
  nonce: string = randomUUID(),
): Record<string, string> {
  const signature = createHmac("sha256", cmsEnv.webRevalidationSecret)
    .update(`${timestamp}.${nonce}.${body}`)
    .digest("base64url");

  return {
    "content-type": "application/json",
    "x-invalidation-nonce": nonce,
    "x-invalidation-signature": signature,
    "x-invalidation-timestamp": timestamp,
  };
}

export async function claimOutboxDeliveryEvents(
  req: PayloadRequest,
  workerId: string,
) {
  const started = await initTransaction(req);

  try {
    const claimed = await postgresTransaction(req).execute<{ id: number }>(sql`
      WITH candidates AS (
        SELECT id
        FROM outbox_events
        WHERE attempts < ${MAX_ATTEMPTS}
          AND next_attempt_at <= now()
          AND type = 'cache.invalidate'
          AND (
            status IN ('pending', 'failed')
            OR (
              status = 'processing'
              AND claimed_at < ${new Date(Date.now() - CLAIM_TIMEOUT_MS).toISOString()}
            )
          )
        ORDER BY created_at
        FOR UPDATE SKIP LOCKED
        LIMIT 50
      )
      UPDATE outbox_events AS events
      SET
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

type DeliveryOutcome = "delivered" | "failed" | "requeued";

type OutboxInvalidationPayload = Extract<
  ReturnType<typeof classifyOutboxDelivery>,
  { kind: "cache-invalidation" }
>["payload"];

async function deliverCacheInvalidation(
  req: PayloadRequest,
  eventId: number,
  currentAttempts: number | null | undefined,
  payload: OutboxInvalidationPayload,
): Promise<DeliveryOutcome> {
  const body = JSON.stringify(payload);
  const startedAt = Date.now();
  const traceId = currentCmsTraceId();

  try {
    const response = await fetch(new URL("/api/revalidate", cmsEnv.webUrl), {
      body,
      headers: {
        ...createInvalidationHeaders(body),
        ...(traceId ? { [TRACE_HEADER]: traceId, } : {}),
      },
      method: "POST",
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      const httpError = new Error(`Web invalidation returned ${response.status}.`);
      Object.assign(httpError, { status: response.status, });
      throw httpError;
    }
    writeCmsTrace(
      {
        component: "provider",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "cms.provider",
        operation: "outbox.cache-invalidation",
        status: response.status,
      },
      "Web cache invalidation completed",
    );
    await req.payload.update({
      collection: "outbox-events",
      data: {
        attempts: (currentAttempts ?? 0) + 1,
        deliveredAt: new Date().toISOString(),
        lastError: null,
        status: "delivered",
      },
      id: eventId,
      overrideAccess: true,
      req,
    });

    return "delivered";
  } catch (error) {
    writeCmsError(
      {
        component: "provider",
        durationMs: Math.max(0, Date.now() - startedAt),
        event: "cms.provider",
        operation: "outbox.cache-invalidation",
      },
      error,
      "Web cache invalidation failed",
    );
    const attempts = (currentAttempts ?? 0) + 1;
    await req.payload.update({
      collection: "outbox-events",
      data: {
        attempts,
        nextAttemptAt: new Date(
          Date.now() + Math.min(3_600_000, 2 ** attempts * 1_000),
        ).toISOString(),
        lastError: error instanceof Error ? error.message.slice(0, 2_000) : "Unknown delivery error.",
        status: "failed",
      },
      id: eventId,
      overrideAccess: true,
      req,
    });

    return "failed";
  }
}

export const outboxDeliveryTask: TaskConfig<OutboxTaskContract> = {
  slug: "deliverOutbox",
  schedule: [{ cron: "* * * * *", queue: "commerce-outbox", }],
  handler: async ({ req, }) => withCmsJob(
    req,
    "deliverOutbox",
    async () => {
      const workerId = randomUUID();
      const ids = await claimOutboxDeliveryEvents(req, workerId);

      if (ids.length === 0) {
        return { output: { delivered: 0, failed: 0, scanned: 0, }, };
      }
      const events = await req.payload.find({
        collection: "outbox-events",
        depth: 0,
        limit: 50,
        overrideAccess: true,
        req,
        sort: "createdAt",
        where: { id: { in: ids, }, },
      });
      let delivered = 0;
      let failed = 0;

      for (const event of events.docs) {
        const delivery = classifyOutboxDelivery(event.type, event.payload);
        const outcome = await match(delivery)
          .with({ kind: "internal", }, async () => {
            await req.payload.update({
              collection: "outbox-events",
              data: {
                claimedAt: null,
                claimedBy: null,
                status: "pending",
              },
              id: event.id,
              overrideAccess: true,
              req,
            });

            return "requeued" satisfies DeliveryOutcome;
          })
          .with({ kind: "invalid", }, async () => {
            logCmsJobItemError(
              "deliverOutbox",
              event.id,
              new Error("OUTBOX_EVENT_INVALID"),
              "CMS outbox event payload is invalid",
            );
            await req.payload.update({
              collection: "outbox-events",
              data: {
                attempts: MAX_ATTEMPTS,
                lastError: "Invalid cache invalidation payload.",
                status: "failed",
              },
              id: event.id,
              overrideAccess: true,
              req,
            });

            return "failed" satisfies DeliveryOutcome;
          })
          .with({ kind: "cache-invalidation", }, async ({ payload, }) =>
            deliverCacheInvalidation(req, event.id, event.attempts, payload))
          .exhaustive();

        if (outcome === "delivered") delivered += 1;
        if (outcome === "failed") failed += 1;
      }

      return { output: { delivered, failed, scanned: events.docs.length, }, };
    },
  ),
  inputSchema: [],
  outputSchema: [
    { name: "delivered", type: "number", required: true, },
    { name: "failed", type: "number", required: true, },
    { name: "scanned", type: "number", required: true, },
  ],
};
