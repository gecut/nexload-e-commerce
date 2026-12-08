import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";

import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { match } from "ts-pattern";
import { z } from "zod";

import { trackingUrl } from "@/modules/orders";

import type {
  CustomOrder,
  CustomOrderAdjustment,
  CustomOrderFile,
  Payment,
} from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";
import type { CustomOrderStatus } from "./lifecycle.service";

import { customOrderBalance } from "./_payment-state.service";

type CustomOrderSummary = Awaited<ReturnType<CustomOrderHandlers["create"]>>;
type CustomOrderDetail = Awaited<ReturnType<CustomOrderHandlers["getForCustomer"]>>;
type CustomerAction = CustomOrderSummary["availableActions"][number];

/** What the customer may pay now: the deposit until its deadline, the balance once production asks for it. */
function customerActions(status: CustomOrderStatus, depositDeadline: string, now: number): CustomerAction[] {
  return match(status)
    .with("awaiting-deposit", (): CustomerAction[] => (Date.parse(depositDeadline) > now ? ["pay-deposit"] : []))
    .with("awaiting-balance", (): CustomerAction[] => ["pay-balance"])
    .with(
      "deposit-paid",
      "design-review",
      "in-production",
      "ready-to-ship",
      "shipped",
      "delivered",
      "cancelled",
      "expired",
      (): CustomerAction[] => [],
    )
    .exhaustive();
}

/** The customer-facing summary of a custom order; titles come from its configuration snapshot, never the live catalog. */
export function toCustomOrderSummary(order: CustomOrder, now = Date.now()): CustomOrderSummary {
  const status = order.status ?? "awaiting-deposit";
  const snapshot = configurationSnapshotSchema.parse(order.configurationSnapshot);

  return {
    availableActions: customerActions(status, order.depositDeadline, now),
    createdAt: order.createdAt,
    depositAmount: order.depositAmount,
    depositDeadline: order.depositDeadline,
    fabricTitle: snapshot.fabric.title,
    id: order.id,
    modelTitle: snapshot.model.title,
    number: order.number,
    orderTotal: order.orderTotal,
    status,
    totalQuantity: order.totalQuantity,
  };
}

/** The tracking link of the custom order; a template that does not give a valid URL yields no link. */
export function customOrderTrackingUrl(order: CustomOrder): string | null {
  const url = trackingUrl(order.shippingMethodSnapshot.trackingUrlTemplate ?? null, order.trackingCode ?? null);

  return url !== null && z.url().safeParse(url).success ? url : null;
}

/** The shipping method of the snapshot as both the customer and the staff see it. */
export function customOrderShippingMethod(order: CustomOrder) {
  const method = order.shippingMethodSnapshot;

  return {
    deliveryEstimate: method.deliveryEstimate,
    paymentMode: method.paymentMode ?? null,
    provider: method.provider ?? null,
    title: method.title,
  };
}

/** One artwork file without its storage details; the bytes are read through `downloadFile`. */
export function projectCustomOrderFile(file: CustomOrderFile) {
  return {
    active: file.active !== false,
    id: file.id,
    placementCode: file.placementCode,
    replacedAt: file.replacedAt ?? null,
    replacementReason: file.replacementReason ?? null,
  };
}

/** One price adjustment as the customer sees it. */
export function projectCustomOrderAdjustment(adjustment: CustomOrderAdjustment) {
  return {
    amount: adjustment.amount,
    createdAt: adjustment.createdAt,
    id: adjustment.id,
    reason: adjustment.reason,
  };
}

function shippingAddress(order: CustomOrder) {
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

function paymentPurpose(payment: Payment): CustomOrderPaymentPurpose | null {
  return match(payment.purpose)
    .with("deposit", "balance", (purpose) => purpose)
    .with("full", () => null)
    .exhaustive();
}

/** One payment of a custom order as both the customer and the staff see it. */
export function projectCustomOrderPayment(payment: Payment) {
  return {
    amount: payment.amount,
    createdAt: payment.createdAt,
    id: payment.id,
    purpose: paymentPurpose(payment),
    status: payment.status ?? "pending",
  };
}

/** The customer-facing detail of a custom order: the summary plus its address, amounts, files, adjustments and payments. */
export function toCustomOrderDetail(
  order: CustomOrder,
  parts: {
    adjustments: CustomOrderAdjustment[];
    balancePaid: number;
    depositPaid: number;
    files: CustomOrderFile[];
    payments: Payment[];
  },
): CustomOrderDetail {
  return {
    ...toCustomOrderSummary(order),
    address: shippingAddress(order),
    adjustments: parts.adjustments.map(projectCustomOrderAdjustment),
    adjustmentTotal: order.adjustmentTotal,
    balanceAmount: customOrderBalance(order, parts.depositPaid),
    balancePaid: parts.balancePaid,
    cancellationReason: order.cancellationReason ?? null,
    cancelledAt: order.cancelledAt ?? null,
    configurationSnapshot: configurationSnapshotSchema.parse(order.configurationSnapshot),
    deliveredAt: order.deliveredAt ?? null,
    depositPaid: parts.depositPaid,
    depositRateBasisPoints: order.depositRateBasisPoints,
    files: parts.files.map(projectCustomOrderFile),
    goodsTotal: order.goodsTotal,
    notes: order.notes ?? null,
    payments: parts.payments.map(projectCustomOrderPayment),
    shippedAt: order.shippedAt ?? null,
    shippingAmount: order.shippingAmount,
    shippingMethod: customOrderShippingMethod(order),
    taxAddedToTotal: order.taxAddedToTotal,
    taxAmount: order.taxAmount,
    taxSnapshot: customOrderEntity.fields.taxSnapshot.schema.nullable().safeParse(order.taxSnapshot ?? null).data ?? null,
    trackingCode: order.trackingCode ?? null,
    trackingUrl: customOrderTrackingUrl(order),
  };
}
