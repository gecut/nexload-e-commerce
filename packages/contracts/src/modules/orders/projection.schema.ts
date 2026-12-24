import {
  orderCustomerActions,
  orderEntity,
  orderEventEntity,
  orderItemEntity,
  refundProjectionSchema
} from "@repo/schema";
import { shippingPaymentModes, shippingProviders } from "@repo/schema/checkout/shipping-method";
import { z } from "zod";

import { isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";
import { pricingSnapshotSchema } from "../catalog/index";
import { addressOutputSchema, staffReceiverSchema } from "../customers/index";

export const orderSummarySchema = z.object({
  availableActions: z.array(z.enum(orderCustomerActions)),
  // Restated as output types: `createdAt` is Payload's timestamp, not an entity field, and the server writes `number`.
  createdAt: isoTimestampSchema,
  finalAmount: moneyAmountSchema,
  id: orderEntity.idSchema,
  number: z.string().min(1),
  status: orderEntity.fields.status.schema,
});

export const orderDetailSchema = orderSummarySchema.extend({
  address: addressOutputSchema.omit({ id: true, isDefault: true, label: true, }),
  discountAmount: moneyAmountSchema,
  discountSnapshot: orderEntity.fields.discountSnapshot.schema,
  items: z.array(z.object({
    id: orderItemEntity.idSchema,
    lineTotal: moneyAmountSchema,
    pricingSnapshot: pricingSnapshotSchema,
    productSnapshot: orderItemEntity.fields.productSnapshot.schema,
    quantity: orderItemEntity.fields.quantity.schema,
    unitPrice: moneyAmountSchema,
  })),
  refunds: z.array(refundProjectionSchema),
  shippingAmount: moneyAmountSchema,
  /** The shipping method as the order recorded it; an order placed before providers existed has null ones. */
  shippingMethod: z.object({
    deliveryEstimate: z.string(),
    paymentMode: z.enum(shippingPaymentModes).nullable(),
    provider: z.enum(shippingProviders).nullable(),
    title: z.string(),
  }),
  subtotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxIncludedInPrices: z.boolean(),
  trackingCode: z.string().nullable(),
  trackingUrl: z.url().nullable(),
});

/**
 * What a staff member may do with an order: its moves, where `cancel` stands for the `cancelled` target, and
 * the correction of the tracking code of a shipped order.
 */
export const staffOrderActions = [
  "processing",
  "shipped",
  "delivered",
  "cancel",
  "set-tracking-code"
] as const;

/** The staff view of one order: its actions, its receiver, its event history and, for an admin, its refunds. */
export const staffOrderViewSchema = z.object({
  actions: z.array(z.enum(staffOrderActions)),
  events: z.array(z.object({
    // Restated: the entity text schema trims with a one-way transform, which `z.encodeAsync` rejects.
    actorName: z.string(),
    actorType: orderEventEntity.fields.actorType.schema,
    // Restated as an output type: `createdAt` is Payload's timestamp, not an entity field.
    createdAt: isoTimestampSchema,
    metadata: orderEventEntity.fields.metadata.schema,
    type: orderEventEntity.fields.type.schema,
  })),
  order: orderSummarySchema.extend({
    trackingCode: z.string().nullable(),
    trackingUrl: z.url().nullable(),
  }),
  receiver: staffReceiverSchema,
  refunds: z.array(refundProjectionSchema.extend({
    /**
     * The transfer destination, only for an admin and a pending refund. Restated as plain strings: the
     * destination field schemas carry one-way transforms, which `z.encodeAsync` rejects.
     */
    destination: z.object({
      cardNumber: z.string().nullable(),
      holderName: z.string().nullable(),
      sheba: z.string().nullable(),
    }).nullable(),
  })),
  trackingRequired: z.boolean(),
});
