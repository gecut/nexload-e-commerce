import type { PayloadRequest } from "payload";

import * as z from "zod";

const storedCreditSchema = z.object({
  credit: z.object({
    readAt: z.string().nullish().transform((value) => value ?? null),
    value: z.number().nullish().transform((value) => value ?? null),
  }).nullish().transform((value) => value ?? { readAt: null, value: null, }),
});

export type SmsCreditSnapshot = { credit: number | null; readAt: string | null };

/** The credit the API last read from the provider, with the time it read it. A never-read snapshot is all null. */
export async function readSmsCredit(req: PayloadRequest): Promise<SmsCreditSnapshot> {
  const raw = await req.payload.findGlobal({ slug: "sms-settings", depth: 0, overrideAccess: true, req, });
  const { credit, } = storedCreditSchema.parse(raw);

  return { credit: credit.value, readAt: credit.readAt, };
}

/** Stores the snapshot the API read. `credit: null` records a read that failed, so the admin sees "unknown". */
export async function recordSmsCredit(req: PayloadRequest, snapshot: { credit: number | null; readAt: string }): Promise<void> {
  await req.payload.updateGlobal({
    slug: "sms-settings",
    context: { skipRevalidate: true, },
    data: { credit: { readAt: snapshot.readAt, value: snapshot.credit, }, },
    depth: 0,
    overrideAccess: true,
    req,
  });
}
