import { cartItemEntity, customerEntity, discountEntity, productVariantEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";
import { cartProjectionSchema, cartQuoteSchema, skippedCartItemSchema } from "./projection.schema";

export const cartsCmsContract = {
  clear: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1)
        .optional(),
      customerId: customerEntity.idSchema.optional(),
    }),
    output: cartProjectionSchema,
  }),
  get: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1)
        .optional(),
      customerId: customerEntity.idSchema.optional(),
    }),
    output: cartProjectionSchema,
  }),
  merge: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1),
      customerId: customerEntity.idSchema,
    }),
    output: cartProjectionSchema.extend({ skippedItems: z.array(skippedCartItemSchema), }),
  }),
  quote: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1)
        .optional(),
      customerId: customerEntity.idSchema.optional(),
      discountCode: discountEntity.fields.code.schema.optional(),
    }),
    output: cartQuoteSchema,
  }),
  removeItem: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1)
        .optional(),
      customerId: customerEntity.idSchema.optional(),
      itemId: cartItemEntity.idSchema,
    }),
    output: cartProjectionSchema,
  }),
  setItem: operation({
    errors: commerceOperationErrors,
    input: z.object({
      anonymousSessionId: z.string().min(1)
        .optional(),
      customerId: customerEntity.idSchema.optional(),
      quantity: cartItemEntity.fields.quantity.schema,
      variantId: productVariantEntity.idSchema,
    }),
    output: cartProjectionSchema,
  }),
} as const satisfies CMSOperationsTree;
