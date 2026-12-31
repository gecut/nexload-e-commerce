import { customerEntity, productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";
import { stockAlertConflictSchema, stockAlertListSchema } from "./projection.schema";

export const stockAlertsCmsContract = {
  /** Asking again for the same variant changes nothing, or sets the row back to waiting after a message. */
  create: operation({
    errors: {
      ...commerceOperationErrors,
      CONFLICT: {
        ...commerceOperationErrors.CONFLICT,
        data: stockAlertConflictSchema,
      },
    },
    input: z.object({
      customerId: customerEntity.idSchema,
      variantId: productVariantEntity.idSchema,
    }),
    output: stockAlertListSchema,
  }),
  list: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, }),
    output: stockAlertListSchema,
  }),
  /** Removing an alert that does not exist is not an error. */
  remove: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      variantId: productVariantEntity.idSchema,
    }),
    output: stockAlertListSchema,
  }),
} as const satisfies CMSOperationsTree;
