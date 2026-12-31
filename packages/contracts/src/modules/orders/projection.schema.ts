import {
  orderCustomerActions,
  orderEntity,
  orderEventEntity,
  orderItemEntity,
  refundProjectionSchema
} from "@repo/schema";
import { shippingPaymentModes, shippingProviders } from "@repo/schema/checkout/shipping-method";
import * as z from "zod";

import { canonicalPhoneSchema, isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";
import { pricingSnapshotSchema } from "../catalog/index";
import { addressOutputSchema, staffReceiverSchema } from "../customers/index";
import { orderReturnSchema } from "../returns/index";

export const orderSummarySchema = z.object({
  availableActions: z.array(z.enum(orderCustomerActions)),
  // Restated as output types: `createdAt` is Payload's timestamp, not an entity field, and the server writes `number`.
  createdAt: isoTimestampSchema,
  finalAmount: moneyAmountSchema,
  id: orderEntity.idSchema,
  number: z.string().min(1),
  status: orderEntity.fields.status.schema,
});

const orderAddressSchema = addressOutputSchema.omit({ id: true, isDefault: true, label: true, });

/** The buyer as the order recorded them; a later change of the account does not change the order. */
const orderBuyerSchema = z.object({ name: z.string().min(1), phone: canonicalPhoneSchema, });

/** The shipping method as the order recorded it; an order placed before providers existed has null ones. */
const orderShippingMethodSchema = z.object({
  deliveryEstimate: z.string(),
  paymentMode: z.enum(shippingPaymentModes).nullable(),
  provider: z.enum(shippingProviders).nullable(),
  title: z.string(),
});

export const orderDetailSchema = orderSummarySchema.extend({
  address: orderAddressSchema,
  customer: orderBuyerSchema,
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
  /** Null until the payment is captured; the receipt exists from then on. */
  paidAt: isoTimestampSchema.nullable(),
  refunds: z.array(refundProjectionSchema),
  /** The return requests of the order, newest first. */
  returns: z.array(orderReturnSchema),
  shippingAmount: moneyAmountSchema,
  shippingMethod: orderShippingMethodSchema,
  subtotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxIncludedInPrices: z.boolean(),
  trackingCode: z.string().nullable(),
  trackingUrl: z.url().nullable(),
});

/**
 * The order as a document to print: the invoice of the customer, the invoice of the panel and the packing slip. It is
 * called a receipt because an "invoice" is the record of the payment SDK.
 */
export const orderReceiptSchema = z.object({
  address: orderAddressSchema,
  buyer: orderBuyerSchema,
  createdAt: isoTimestampSchema,
  discountAmount: moneyAmountSchema,
  finalAmount: moneyAmountSchema,
  lines: z.array(z.object({
    id: orderItemEntity.idSchema,
    lineTotal: moneyAmountSchema,
    quantity: orderItemEntity.fields.quantity.schema,
    /** The stock code. */
    sku: z.string().min(1),
    title: z.string().min(1),
    unitPrice: moneyAmountSchema,
    variantTitle: z.string(),
  })),
  number: z.string().min(1),
  /** Null only in the panel, where staff may print an order that is not paid. */
  paidAt: isoTimestampSchema.nullable(),
  /** Only money that has gone back to the customer. */
  refunds: z.array(z.object({ amount: moneyAmountSchema, transferredAt: isoTimestampSchema.nullable(), })),
  seller: z.object({ name: z.string().min(1), phone: z.string().nullable(), }),
  shippingAmount: moneyAmountSchema,
  shippingMethod: orderShippingMethodSchema,
  subtotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxIncludedInPrices: z.boolean(),
});

export type OrderReceipt = z.infer<typeof orderReceiptSchema>;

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
