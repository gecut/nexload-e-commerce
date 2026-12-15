import type { PayloadRequest } from "payload";

export type SmsQueueBacklog = {
  outboxPending: number
  smsClaimed: number
  smsFailed: number
  smsQueued: number
};

async function countDocs(
  req: PayloadRequest,
  collection: "outbox-events" | "sms-messages",
  status: string,
): Promise<number> {
  const result = await req.payload.count({
    collection,
    overrideAccess: true,
    req,
    where: { status: { equals: status, }, },
  });

  return result.totalDocs;
}

/** Counts the SMS queue states and the outbox events waiting for the projector. */
export async function readSmsQueueBacklog(req: PayloadRequest): Promise<SmsQueueBacklog> {
  // Sequential: parallel Local API calls on one request may share a transaction connection.
  const smsQueued = await countDocs(req, "sms-messages", "queued");
  const smsClaimed = await countDocs(req, "sms-messages", "claimed");
  const smsFailed = await countDocs(req, "sms-messages", "failed");
  const outboxPending = await countDocs(req, "outbox-events", "pending");

  return { outboxPending, smsClaimed, smsFailed, smsQueued, };
}
