import { type orderDetailSchema, type OrderReturn, type orderSummarySchema, pricingSnapshotSchema } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import * as z from "zod";

import type { CustomerCancelUntil } from "@/modules/settings";

import { refundProjection } from "@/modules/refunds";

import type { Order, OrderItem, OrderRefund } from "../../generated/payload-types";

import { customerActions } from "./lifecycle.service";
import { streetLine } from "./street-line.util";
import { readTaxSnapshot } from "./tax-snapshot.util";
import { trackingUrl } from "./tracking.util";

export type OrderSummary = z.output<typeof orderSummarySchema>;
export type OrderDetail = z.output<typeof orderDetailSchema>;

export type SummaryContext = {
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  needsRefundDestination: boolean;
  takesReturns: boolean;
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
      takesReturns: context.takesReturns,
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
export function orderTrackingUrl(order: Order): string | null {
  const url = trackingUrl(order.shippingMethodSnapshot.trackingUrlTemplate ?? null, order.trackingCode ?? null);

  return url !== null && z.url().safeParse(url).success ? url : null;
}

/** Where the order goes and who takes it, as the order recorded them. */
export function orderAddress(order: Order) {
  const snapshot = order.shippingAddressSnapshot;

  return {
    ...snapshot,
    fullAddress: streetLine(snapshot),
    phone: snapshot.recipientPhone,
    receiverName: [snapshot.recipientFirstName, snapshot.recipientLastName].join(" "),
  };
}

/** The buyer as the order recorded them. */
export function orderBuyer({ customerSnapshot }: Pick<Order, "customerSnapshot">) {
  return {
    name: [customerSnapshot.firstName, customerSnapshot.lastName].join(" "),
    phone: customerSnapshot.phone,
  };
}

/** The shipping method as the order recorded it. */
export function orderShippingMethod({ shippingMethodSnapshot }: Pick<Order, "shippingMethodSnapshot">) {
  return {
    deliveryEstimate: shippingMethodSnapshot.deliveryEstimate,
    paymentMode: shippingMethodSnapshot.paymentMode ?? null,
    provider: shippingMethodSnapshot.provider ?? null,
    title: shippingMethodSnapshot.title,
  };
}

/** The customer-facing detail of an order: the summary plus its address, lines, refunds, returns, amounts and shipment. */
export function toOrderDetail(
  order: Order,
  parts: {
    context: SummaryContext;
    items: OrderItem[];
    paidAt: null | string;
    refunds: OrderRefund[];
    returns: OrderReturn[];
  },
): OrderDetail {
  return {
    ...toOrderSummary(order, parts.context),
    address: orderAddress(order),
    customer: orderBuyer(order),
    discountAmount: order.discountAmount,
    discountSnapshot: orderEntity.fields.discountSnapshot.schema.parse(order.discountSnapshot ?? null),
    items: parts.items.map(projectOrderItem),
    paidAt: parts.paidAt,
    refunds: parts.refunds.map(refundProjection),
    returns: parts.returns,
    shippingAmount: order.shippingAmount,
    shippingMethod: orderShippingMethod(order),
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    taxIncludedInPrices: readTaxSnapshot(order.taxSnapshot)?.pricesIncludeTax === true,
    trackingCode: order.trackingCode ?? null,
    trackingUrl: orderTrackingUrl(order),
  };
}
