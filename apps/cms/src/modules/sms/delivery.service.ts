import type { PayloadRequest } from "payload";

import { buildSmsTokens, type SmsTokenData } from "./tokens.util";

/** Queues one pending SMS delivery with its template key and built tokens; the delivery job sends it. */
export async function createSmsDelivery(
  req: PayloadRequest,
  input: {
    data: SmsTokenData
    idempotencyKey: string
    nextAttemptAt: Date
    notification: number | null
    recipient: string
  },
): Promise<void> {
  await req.payload.create({
    collection: "notification-deliveries",
    data: {
      attempts: 0,
      channel: "sms",
      idempotencyKey: input.idempotencyKey,
      nextAttemptAt: input.nextAttemptAt.toISOString(),
      notification: input.notification,
      provider: "kavenegar",
      recipient: input.recipient,
      status: "pending",
      templateKey: input.data.key,
      tokens: buildSmsTokens(input.data),
    },
    overrideAccess: true,
    req,
  });
}
