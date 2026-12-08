import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { match } from "ts-pattern";

import type { CustomOrder } from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";
import type { CustomOrderStatus } from "./lifecycle.service";

type CustomOrderSummary = Awaited<ReturnType<CustomOrderHandlers["create"]>>;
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
