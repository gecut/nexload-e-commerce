import {
  inquiryEntity,
  orderEntity,
  paymentEntity,
  paymentRefundEntity,
  paymentRejectionReasonSchema
} from "@repo/schema";
import { z } from "zod";

import { moneyAmountSchema } from "../../shared/lib/index";

const orderEventPayloadSchema = z.object({ orderId: orderEntity.idSchema, });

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
      payload: z.object({ inquiryId: inquiryEntity.idSchema, }),
      type: z.literal("inquiry.submitted"),
    })
  ]
);

export const outboxEventSchema = notificationOutboxEventSchema;

export type NotificationOutboxEvent = z.infer<typeof notificationOutboxEventSchema>;
export type OutboxEvent = z.infer<typeof outboxEventSchema>;
