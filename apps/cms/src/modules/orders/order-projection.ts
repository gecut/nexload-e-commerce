import type { orderSummarySchema } from "@repo/contracts/cms";
import type { z } from "zod";

import type { Order } from "../../generated/payload-types";
import type { CustomerCancelUntil } from "../settings/commerce-policy";

import { customerActions } from "./order-lifecycle";

export type OrderSummary = z.output<typeof orderSummarySchema>;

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
    finalAmount: order.finalAmount,
    id: order.id,
    status,
  };
}
