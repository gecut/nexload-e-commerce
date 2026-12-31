import * as z from "zod";

/** Why the shop refused a payment it captured: the target could not take it, or the amount was wrong. */
export const paymentRejectionReasons = [
  "order-expired",
  "order-cancelled",
  "order-already-paid",
  "amount-mismatch",
  "session-expired"
] as const;

export const paymentRejectionReasonSchema = z.enum(paymentRejectionReasons);

export type PaymentRejectionReason = z.infer<typeof paymentRejectionReasonSchema>;
