import type { PayloadRequest } from "payload";

/**
 * Counts the SMS messages a phone received since a moment: login codes (auth challenges of every purpose)
 * plus sent notification deliveries. The daily limit per phone compares against this one count.
 * `overrideAccess` is for system callers without a user, such as the delivery job.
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

  return challenges.totalDocs + deliveries.totalDocs;
}
