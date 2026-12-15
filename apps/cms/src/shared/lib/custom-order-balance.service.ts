import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PayloadRequest } from "payload";

import { computeBalance } from "@repo/schema/custom-orders/pricing";

import type { Payment } from "../../generated/payload-types";

/**
 * Every payment of a custom order, oldest first. System read: the lifecycle runs in jobs and payment handlers too.
 * The one source of the custom-order money state: the lifecycle, the views and the balance invoice all read it.
 */
export async function customOrderPayments(req: PayloadRequest, customOrderId: number): Promise<Payment[]> {
  const payments = await req.payload.find({
    collection: "payments",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });

  return payments.docs;
}

/** The money captured so far for one purpose: the paid amount of every payment of that purpose. */
export function capturedAmount(
  payments: ReadonlyArray<Pick<Payment, "paidAmount" | "purpose">>,
  purpose: CustomOrderPaymentPurpose,
): number {
  return payments
    .filter((payment) => payment.purpose === purpose)
    .reduce((sum, payment) => sum + payment.paidAmount, 0);
}

/** The balance a custom order owes now; zero or negative when the deposit already covers it. */
export function customOrderBalance(
  customOrder: { adjustmentTotal: number; orderTotal: number; shippingAmount: number },
  depositPaid: number,
): number {
  return computeBalance({
    adjustmentTotal: customOrder.adjustmentTotal,
    depositPaid,
    orderTotal: customOrder.orderTotal,
    prepaidShipping: customOrder.shippingAmount,
  });
}
