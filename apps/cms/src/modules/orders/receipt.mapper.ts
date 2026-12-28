import type { OrderReceipt } from "@repo/contracts/cms";

import type { Order, OrderItem, OrderRefund } from "../../generated/payload-types";

import { orderAddress, orderBuyer, orderShippingMethod } from "./order.mapper";
import { readTaxSnapshot } from "./tax-snapshot.util";

/**
 * The order as a document to print, the same for its customer and for staff. Every amount is the one that the order
 * recorded; nothing is computed again.
 */
export function toOrderReceipt(
  order: Order,
  parts: { items: OrderItem[]; paidAt: null | string; refunds: OrderRefund[]; seller: OrderReceipt["seller"] },
): OrderReceipt {
  return {
    address: orderAddress(order),
    buyer: orderBuyer(order),
    createdAt: order.createdAt,
    discountAmount: order.discountAmount,
    finalAmount: order.finalAmount,
    lines: parts.items.map(({ id, lineTotal, productSnapshot, quantity, unitPrice, }) => ({
      id,
      lineTotal,
      quantity,
      sku: productSnapshot.sku,
      title: productSnapshot.title,
      unitPrice,
      variantTitle: productSnapshot.variantTitle,
    })),
    number: order.number,
    paidAt: parts.paidAt,
    // A pending refund has not reached the customer, and a rejected one never will.
    refunds: parts.refunds
      .filter(({ status, }) => status === "paid")
      .map(({ amount, transferredAt, }) => ({ amount, transferredAt: transferredAt ?? null, })),
    seller: parts.seller,
    shippingAmount: order.shippingAmount,
    shippingMethod: orderShippingMethod(order),
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    taxIncludedInPrices: readTaxSnapshot(order.taxSnapshot)?.pricesIncludeTax === true,
  };
}
