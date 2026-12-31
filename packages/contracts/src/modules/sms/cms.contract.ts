import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { canonicalPhoneSchema } from "../../shared/lib/index";

export const smsCmsContract = {
  getCredit: operation({
    input: z.object({}),
    output: z.object({ credit: z.number().nullable(), readAt: z.iso.datetime().nullable(), }),
  }),
  recordCredit: operation({
    input: z.object({ credit: z.number().nullable(), readAt: z.iso.datetime(), }),
    output: z.object({ ok: z.literal(true), }),
  }),
  sendTest: operation({
    input: z.object({ phone: canonicalPhoneSchema, }),
    output: z.object({ result: z.enum(["queued", "invalid-receptor",]), }),
  }),
} as const satisfies CMSOperationsTree;
