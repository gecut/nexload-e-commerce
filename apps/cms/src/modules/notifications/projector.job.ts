import type { NotificationOutboxEvent } from "@repo/contracts/cms";
import type { PayloadRequest, TaskConfig } from "payload";

import { randomUUID } from "node:crypto";

import { notificationOutboxEventSchema } from "@repo/contracts/cms";
import { commitTransaction, initTransaction, killTransaction } from "payload";

import { claimOutboxEvents, markOutboxDelivered, markOutboxFailed } from "@/modules/integration";
import { logCmsJobItemError, withCmsJob } from "@/shared/lib";

import { projectNotificationEvent } from "./_event-projection.service";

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

export async function claimNotificationEvents(
  req: PayloadRequest,
  workerId: string,
): Promise<number[]> {
  return claimOutboxEvents(req, {
    claimTimeoutMs: PROJECTION_CLAIM_TIMEOUT_MS,
    limit: CLAIM_LIMIT,
    maxAttempts: MAX_PROJECTION_ATTEMPTS,
    types: NOTIFICATION_EVENT_TYPES,
    workerId,
  });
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
    await projectNotificationEvent(req, event.id, parsed.data, now);
    const finalized = await markOutboxDelivered(req, event.id, workerId);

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

    return await markOutboxFailed(req, eventId, {
      attempts,
      errorCode: "NOTIFICATION_PROJECTION_FAILED",
      maxAttempts: MAX_PROJECTION_ATTEMPTS,
      workerId,
    }) ? "failed" : "skipped";
  }
}

export const notificationProjectorJob: TaskConfig<NotificationProjectorTaskContract> = {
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
