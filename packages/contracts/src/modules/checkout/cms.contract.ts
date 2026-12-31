import { addressEntity, customerEntity, discountEntity, shippingMethodEntity } from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, moneyAmountSchema, placeOrderErrors } from "../../shared/lib/index";
import { orderSummarySchema } from "../orders/index";
import { checkoutPreviewSchema } from "./projection.schema";

export const checkoutCmsContract = {
  placeOrder: operation({
    errors: { ...commerceOperationErrors, ...placeOrderErrors, },
    input: z.object({
      addressId: addressEntity.idSchema,
      customerId: customerEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      /** The `finalAmount` of the preview the customer saw; another total answers `PRICE_CHANGED`. */
      expectedTotal: moneyAmountSchema,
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
      customerId: customerEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      shippingMethodId: shippingMethodEntity.idSchema.optional(),
    }),
    output: checkoutPreviewSchema,
  }),
} as const satisfies CMSOperationsTree;
