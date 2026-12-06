import { smsSendResultKindSchema } from "@repo/schema/notifications/sms-template";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { canonicalPhoneSchema } from "../../shared/lib/index";

export const smsCmsContract = {
  getCredit: operation({
    input: z.object({}),
    output: z.object({ credit: z.number().nullable(), }),
  }),
  sendTest: operation({
    input: z.object({ phone: canonicalPhoneSchema, }),
    output: z.object({
      result: smsSendResultKindSchema,
    }),
  }),
} as const satisfies CMSOperationsTree;
