import type { PayloadRequest } from "payload";

import { computeBalance } from "@repo/schema/custom-orders/pricing";

import type { Payment } from "../../generated/payload-types";

/**
 * Whether a gateway verification of the custom order is running. Reads every attempt: the lifecycle also runs in
 * the scheduled expiry job and in the payment verification, which act for the system.
 */
export async function hasVerifyingCustomOrderAttempt(req: PayloadRequest, customOrderId: number): Promise<boolean> {
  const verifying = await req.payload.count({
    collection: "payment-attempts",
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

/** The deposit money captured so far: the paid amount of every deposit payment. */
export function capturedDeposit(payments: Payment[]): number {
  return payments
    .filter((payment) => payment.purpose === "deposit")
    .reduce((sum, payment) => sum + payment.paidAmount, 0);
}

/** The balance money captured so far: the paid amount of every balance payment. */
export function capturedBalance(payments: Payment[]): number {
  return payments
    .filter((payment) => payment.purpose === "balance")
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
