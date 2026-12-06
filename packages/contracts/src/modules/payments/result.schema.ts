import { z } from "zod";

/**
 * The `outcome` query value of the API -> web `/payment/result` redirect: the API writes it, the web reads it.
 * A callback that cannot be tied to a payment at all is reported as `error`.
 */
export const paymentResultOutcomes = ["succeeded", "failed", "cancelled", "rejected", "pending", "error"] as const;

export const paymentResultOutcomeSchema = z.enum(paymentResultOutcomes);

export type PaymentResultOutcome = z.infer<typeof paymentResultOutcomeSchema>;
