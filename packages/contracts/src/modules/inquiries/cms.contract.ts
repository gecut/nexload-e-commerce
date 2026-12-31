import { contactInquiryInputSchema, inquiryEntity, supplierInquiryInputSchema } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";

export const inquiriesCmsContract = {
  submitContact: operation({
    errors: commerceOperationErrors,
    input: contactInquiryInputSchema,
    output: z.object({
      inquiryId: inquiryEntity.idSchema,
      received: z.literal(true),
    }),
  }),
  submitSupplierApplication: operation({
    errors: commerceOperationErrors,
    input: supplierInquiryInputSchema,
    output: z.object({
      inquiryId: inquiryEntity.idSchema,
      received: z.literal(true),
    }),
  }),
} as const satisfies CMSOperationsTree;
