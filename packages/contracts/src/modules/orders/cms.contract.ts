import {
  customerEntity,
  orderBounds,
  orderEntity,
  paymentRefundEntity,
  refundProjectionSchema
} from "@repo/schema";
import * as z from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors, pageNumberSchema, pageSizeSchema } from "../../shared/lib/index";
import { refundDestinationInputSchema } from "../refunds/index";
import { orderDetailSchema, orderReceiptSchema, orderSummarySchema, staffOrderViewSchema } from "./projection.schema";

/**
 * A shipment tracking code; `orders.transition` and `orders.setTrackingCode` share it. The bounds come from
 * `orderBounds`, but the schema is restated: `orderEntity.fields.trackingCode.schema` is the nullable form, which
 * turns blank input into null with a one-way transform (not codec-safe), and its type does not expose the
 * required, non-nullable branch these inputs need.
 */
const trackingCodeSchema = z.string().trim()
  .min(orderBounds.trackingCode.minLength)
  .max(orderBounds.trackingCode.maxLength)
  .regex(orderBounds.trackingCode.pattern);

export const ordersCmsContract = {
  cancel: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
      reason: z.string().trim()
        .max(orderBounds.cancellationReason.maxLength)
        .optional(),
    }),
    output: orderSummarySchema,
  }),
  cancelByStaff: operation({
    errors: commerceOperationErrors,
    input: z.object({
      orderId: orderEntity.idSchema,
      reason: z.string().trim()
        .min(1)
        .max(orderBounds.cancellationReason.maxLength),
    }),
    output: orderSummarySchema,
  }),
  getForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
    }),
    output: orderDetailSchema,
  }),
  /** Only for a paid order; any other order answers `CONFLICT`. */
  getReceiptForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
    }),
    output: orderReceiptSchema,
  }),
  getStaffReceipt: operation({
    errors: commerceOperationErrors,
    input: z.object({ orderId: orderEntity.idSchema, }),
    output: orderReceiptSchema,
  }),
  getStaffView: operation({
    errors: commerceOperationErrors,
    input: z.object({ orderId: orderEntity.idSchema, }),
    output: staffOrderViewSchema,
  }),
  listForCustomer: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: customerEntity.idSchema, page: pageNumberSchema, pageSize: pageSizeSchema, }),
    output: z.object({
      items: z.array(orderSummarySchema),
      page: z.number().int()
        .positive(),
      totalItems: z.number().int()
        .nonnegative(),
      totalPages: z.number().int()
        .nonnegative(),
    }),
  }),
  submitRefundDestination: operation({
    errors: commerceOperationErrors,
    input: refundDestinationInputSchema.extend({
      customerId: customerEntity.idSchema,
      orderId: orderEntity.idSchema,
      refundId: paymentRefundEntity.idSchema,
    }),
    output: refundProjectionSchema,
  }),
  setTrackingCode: operation({
    errors: commerceOperationErrors,
    input: z.object({ orderId: orderEntity.idSchema, trackingCode: trackingCodeSchema, }),
    output: orderSummarySchema,
  }),
  transition: operation({
    errors: commerceOperationErrors,
    input: z.object({
      orderId: orderEntity.idSchema,
      status: z.enum([
        "processing",
        "shipped",
        "delivered"
      ]),
      trackingCode: trackingCodeSchema.optional(),
    }),
    output: orderSummarySchema,
  }),
} as const satisfies CMSOperationsTree;
