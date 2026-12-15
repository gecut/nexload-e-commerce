import type { CustomOrderPaymentPurpose } from "@repo/contracts/custom-orders";
import type { PayloadRequest } from "payload";

import { computeBalance } from "@repo/schema/custom-orders/pricing";

import type { Payment } from "../../generated/payload-types";

/**
 * Whether a gateway verification of the custom order is running. Reads every attempt: the lifecycle also runs in
 * the scheduled expiry job and in the payment verification, which act for the system.
 */
export async function hasVerifyingCustomOrderAttempt(req: PayloadRequest, customOrderId: number): Promise<boolean> {
  const verifying = await req.payload.count({
    collection: "legacy-payment-attempts",
    overrideAccess: true,
    req,
    where: {
      and: [
        { "payment.customOrder": { equals: customOrderId, }, },
        { status: { equals: "verifying", }, }
      ],
    },
  });

  return verifying.totalDocs > 0;
}

/** Every payment of a custom order, oldest first. */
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
export function capturedAmount(payments: Payment[], purpose: CustomOrderPaymentPurpose): number {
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
