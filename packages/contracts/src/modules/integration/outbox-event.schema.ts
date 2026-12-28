import {
  inquiryEntity,
  orderEntity,
  orderReturnEntity,
  paymentEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema,
  productEntity,
  productVariantEntity
} from "@repo/schema";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";

const customOrderEventPayloadSchema = z.object({ customOrderId: customOrderEntity.idSchema, });
const orderEventPayloadSchema = z.object({ orderId: orderEntity.idSchema, });

const returnEventPayloadSchema = orderEventPayloadSchema.extend({ returnId: orderReturnEntity.idSchema, });

const refundOutboxPayloadSchema = z.object({
  amount: moneyAmountSchema,
  orderId: orderEntity.idSchema,
  paymentId: paymentEntity.idSchema,
  refundId: paymentRefundEntity.idSchema,
});

export const notificationOutboxEventSchema = z.discriminatedUnion(
  "type", [
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.placed"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.processing"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.shipped"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.delivered"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.cancelled"),
    }),
    z.object({
      payload: orderEventPayloadSchema,
      type: z.literal("order.expired"),
    }),
    z.object({
      payload: z.object({
        orderId: orderEntity.idSchema,
        paymentId: paymentEntity.idSchema,
        succeeded: z.boolean(),
      }),
      type: z.literal("payment.verified"),
    }),
    z.object({
      payload: z.object({
        orderId: orderEntity.idSchema,
        reason: paymentRejectionReasonSchema,
      }),
      type: z.literal("payment.rejected"),
    }),
    z.object({
      payload: refundOutboxPayloadSchema,
      type: z.literal("refund.opened"),
    }),
    z.object({
      payload: refundOutboxPayloadSchema,
      type: z.literal("refund.settled"),
    }),
    z.object({
      payload: returnEventPayloadSchema,
      type: z.literal("return.requested"),
    }),
    z.object({
      payload: returnEventPayloadSchema.extend({ status: z.enum(["approved", "rejected"]), }),
      type: z.literal("return.decided"),
    }),
    z.object({
      payload: z.object({ inquiryId: inquiryEntity.idSchema, }),
      type: z.literal("inquiry.submitted"),
    }),
    z.object({
      payload: z.object({
        /** The stock that was left when it reached the alert level. */
        quantity: z.number().int()
          .min(0),
        variantId: productVariantEntity.idSchema,
      }),
      type: z.literal("inventory.low-stock"),
    }),
    z.object({
      payload: customOrderEventPayloadSchema,
      type: z.literal("custom-order.deposit-paid"),
    }),
    z.object({
      payload: customOrderEventPayloadSchema,
      type: z.literal("custom-order.balance-ready"),
    }),
    z.object({
      payload: customOrderEventPayloadSchema,
      type: z.literal("custom-order.shipped"),
    })
  ]
);

export const searchOutboxEventSchema = z.discriminatedUnion(
  "type", [
    z.object({
      payload: z.object({ productId: productEntity.idSchema, }),
      type: z.literal("search.product.sync"),
    }),
    z.object({
      payload: z.object({}).strict(),
      type: z.literal("search.catalog.rebuild"),
    })
  ]
);

export const outboxEventSchema = z.discriminatedUnion(
  "type", [...notificationOutboxEventSchema.options, ...searchOutboxEventSchema.options]
);

export type NotificationOutboxEvent = z.infer<typeof notificationOutboxEventSchema>;
export type SearchOutboxEvent = z.infer<typeof searchOutboxEventSchema>;
export type OutboxEvent = z.infer<typeof outboxEventSchema>;
