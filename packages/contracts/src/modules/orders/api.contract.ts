import { oc } from "@orpc/contract";
import { orderBounds, orderEntity, paymentRefundEntity, refundProjectionSchema } from "@repo/schema";
import * as z from "zod";

import { pageInputSchema } from "../../shared/lib/index";
import { refundDestinationInputSchema } from "../refunds/index";
import { orderDetailSchema, orderReceiptSchema, orderSummarySchema } from "./projection.schema";

export const ordersApiContract = {
  cancel: oc.route({ method: "POST", path: "/orders/{orderId}/cancel", })
    .input(z.object({
      orderId: orderEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(orderBounds.cancellationReason.maxLength),
    }))
    .output(orderSummarySchema),
  detail: oc.route({ method: "GET", path: "/orders/{orderId}", })
    .input(z.object({ orderId: orderEntity.idSchema, }))
    .output(orderDetailSchema),
  list: oc.route({ method: "GET", path: "/orders", })
    .input(pageInputSchema)
    .output(z.object({
      items: z.array(orderSummarySchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    })),
  /** Only for a paid order; any other order answers `CONFLICT`. */
  receipt: oc.route({ method: "GET", path: "/orders/{orderId}/receipt", })
    .input(z.object({ orderId: orderEntity.idSchema, }))
    .output(orderReceiptSchema),
  submitRefundDestination: oc.route({ method: "POST", path: "/orders/{orderId}/refunds/{refundId}/destination", })
    .input(refundDestinationInputSchema.extend({
      orderId: orderEntity.idSchema,
      refundId: paymentRefundEntity.idSchema,
    }))
    .output(refundProjectionSchema),
};
