import { type orderDetailSchema, type orderSummarySchema, pricingSnapshotSchema } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import { z } from "zod";

import type { Order, OrderItem, PaymentRefund } from "../../generated/payload-types";
import type { CustomerCancelUntil } from "../settings/commerce-policy";

import { trackingUrl } from "../checkout/shipping-policy";
import { refundProjection } from "../payments/refunds";
import { customerActions } from "./order-lifecycle";
import { readTaxSnapshot } from "./order-tax-snapshot";

export type OrderSummary = z.output<typeof orderSummarySchema>;
export type OrderDetail = z.output<typeof orderDetailSchema>;

export type SummaryContext = {
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  needsRefundDestination: boolean;
};

/** The customer-facing summary of an order; its actions come from the lifecycle rules. */
export function toOrderSummary(order: Order, context: SummaryContext): OrderSummary {
  const status = order.status ?? "pending-payment";

  return {
    availableActions: customerActions({
      customerCancelUntil: context.customerCancelUntil,
      hasVerifyingAttempt: context.hasVerifyingAttempt,
      needsRefundDestination: context.needsRefundDestination,
      status,
    }),
    createdAt: order.createdAt,
    finalAmount: order.finalAmount,
    id: order.id,
    number: order.number,
    status,
  };
}

/** One order line as the customer sees it. */
export function projectOrderItem(item: OrderItem) {
  const pricingSnapshot = pricingSnapshotSchema.parse(item.pricingSnapshot);
  const productSnapshot = orderItemEntity.fields.productSnapshot.schema.parse(item.productSnapshot);

  return {
    id: item.id,
    lineTotal: item.lineTotal,
    pricingSnapshot,
    productSnapshot,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

/** The tracking link of the order; a template that does not give a valid URL yields no link. */
function orderTrackingUrl(order: Order): string | null {
  const url = trackingUrl(order.shippingMethodSnapshot.trackingUrlTemplate ?? null, order.trackingCode ?? null);

  return url !== null && z.url().safeParse(url).success ? url : null;
}

function orderAddress(order: Order) {
  const snapshot = order.shippingAddressSnapshot;

  return {
    ...snapshot,
    fullAddress: [
      snapshot.addressLine,
      `پلاک ${snapshot.plaque}`,
      snapshot.unit ? `واحد ${snapshot.unit}` : null,
    ].filter(Boolean).join("، "),
    phone: snapshot.recipientPhone,
    receiverName: [snapshot.recipientFirstName, snapshot.recipientLastName].join(" "),
  };
}

/** The customer-facing detail of an order: the summary plus its address, lines, refunds, amounts and shipment. */
export function toOrderDetail(
  order: Order,
  parts: { context: SummaryContext; items: OrderItem[]; refunds: PaymentRefund[] },
): OrderDetail {
  const shippingMethod = order.shippingMethodSnapshot;

  return {
    ...toOrderSummary(order, parts.context),
    address: orderAddress(order),
    discountAmount: order.discountAmount,
    discountSnapshot: orderEntity.fields.discountSnapshot.schema.parse(order.discountSnapshot ?? null),
    items: parts.items.map(projectOrderItem),
    refunds: parts.refunds.map(refundProjection),
    shippingAmount: order.shippingAmount,
    shippingMethod: {
      deliveryEstimate: shippingMethod.deliveryEstimate,
      paymentMode: shippingMethod.paymentMode ?? null,
      provider: shippingMethod.provider ?? null,
      title: shippingMethod.title,
    },
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    taxIncludedInPrices: readTaxSnapshot(order.taxSnapshot)?.pricesIncludeTax === true,
    trackingCode: order.trackingCode ?? null,
    trackingUrl: orderTrackingUrl(order),
  };
}
