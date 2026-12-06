import { addressEntity, discountEntity, shippingMethodEntity, customerEntity as userEntity } from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";
import { orderSummarySchema } from "../orders/index";
import { checkoutPreviewSchema } from "./projection.schema";

export const checkoutCmsContract = {
  placeOrder: operation({
    errors: commerceOperationErrors,
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: userEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      idempotencyKey: z.uuid(),
      shippingMethodId: shippingMethodEntity.idSchema,
    }),
    output: orderSummarySchema,
  }),
  preview: operation({
    errors: commerceOperationErrors,
    input: z.object({
      /** Absent: the default address, else the newest. */
      addressId: addressEntity.idSchema.optional(),
      customerId: userEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      shippingMethodId: shippingMethodEntity.idSchema.optional(),
    }),
    output: checkoutPreviewSchema,
  }),
} as const satisfies CMSOperationsTree;
