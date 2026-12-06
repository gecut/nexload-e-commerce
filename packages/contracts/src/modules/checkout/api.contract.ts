import { oc } from "@orpc/contract";
import { addressEntity, discountEntity, shippingMethodEntity } from "@repo/schema";
import { z } from "zod";

import { orderSummarySchema } from "../orders/index";
import { checkoutPreviewSchema } from "./projection.schema";

export const checkoutApiContract = {
  placeOrder: oc.route({ method: "POST", path: "/checkout/orders", })
    .input(z.object({
      addressId: addressEntity.idSchema,
      discountCode: discountEntity.fields.code.schema.optional(),
      idempotencyKey: z.uuid(),
      shippingMethodId: shippingMethodEntity.idSchema,
    }))
    .output(orderSummarySchema),
  preview: oc.route({ method: "POST", path: "/checkout/preview", })
    .input(z.object({
      /** Absent: the default address, else the newest. */
      addressId: addressEntity.idSchema.optional(),
      discountCode: discountEntity.fields.code.schema.optional(),
      shippingMethodId: shippingMethodEntity.idSchema.optional(),
    }))
    .output(checkoutPreviewSchema),
};
