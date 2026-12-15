import type { PayloadRequest } from "payload";

import { normalizeIranMobile } from "@nexload-sdk/persian";

/**
 * Counts the SMS messages a phone received since a moment: login codes (auth challenges of every purpose)
 * plus every non-failed `sms-messages` row (queued, claimed or sent), plus sent legacy notification deliveries
 * while the legacy log drains. The daily limit per phone compares against this one count.
 * `sms-messages` stores the receptor as `09XXXXXXXXX`, so the phone is normalized the same way; it is read with
 * `overrideAccess: true` because the collection denies reads to non-admins. `overrideAccess` applies to the other
 * two collections and is for system callers without a user, such as the delivery job.
 * A legacy delivery and its new-log twin cannot be linked, so a message in both logs counts twice during the drain.
 */
export async function countSmsToPhoneSince(
  req: PayloadRequest,
  phone: string,
  since: Date,
  { overrideAccess = false, }: { overrideAccess?: boolean } = {},
): Promise<number> {
  const sinceIso = since.toISOString();
  // Sequential: parallel Local API calls on one request may share a transaction connection.
  const challenges = await req.payload.count({
    collection: "auth-challenges",
    overrideAccess,
    req,
    where: {
      and: [
        { phone: { equals: phone, }, },
        { createdAt: { greater_than: sinceIso, }, },
      ],
    },
  });
  const messages = await req.payload.count({
    collection: "sms-messages",
    overrideAccess: true,
    req,
    where: {
      and: [
        { receptor: { equals: normalizeIranMobile(phone) ?? phone, }, },
        { status: { not_equals: "failed", }, },
        { createdAt: { greater_than_equal: sinceIso, }, },
      ],
    },
  });
  const deliveries = await req.payload.count({
    collection: "notification-deliveries",
    overrideAccess,
    req,
    where: {
      and: [
        { recipient: { equals: phone, }, },
        { status: { equals: "sent", }, },
        { sentAt: { greater_than: sinceIso, }, },
      ],
    },
  });

  return challenges.totalDocs + messages.totalDocs + deliveries.totalDocs;
}
