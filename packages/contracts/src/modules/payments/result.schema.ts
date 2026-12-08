import { orderEntity } from "@repo/schema";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { customOrderPaymentPurposeSchema } from "../custom-orders/index";

/**
 * The `outcome` query value of the API -> web `/payment/result` redirect: the API writes it, the web reads it.
 * A callback that cannot be tied to a payment at all is reported as `error`.
 */
export const paymentResultOutcomes = ["succeeded", "failed", "cancelled", "rejected", "pending", "error"] as const;

export const paymentResultOutcomeSchema = z.enum(paymentResultOutcomes);

export type PaymentResultOutcome = z.infer<typeof paymentResultOutcomeSchema>;

/**
 * What a payment pays for: a storefront order pays `full`; a custom order pays `deposit`, then `balance`.
 * The CMS reports it with every verification; the API writes it into the `/payment/result` redirect.
 */
export const paymentTargetSchema = z.discriminatedUnion("targetType", [
  z.object({
    orderId: orderEntity.idSchema,
    purpose: z.literal("full"),
    targetType: z.literal("order"),
  }),
  z.object({
    customOrderId: customOrderEntity.idSchema,
    purpose: customOrderPaymentPurposeSchema,
    targetType: z.literal("custom-order"),
  })
]);

export type PaymentTarget = z.infer<typeof paymentTargetSchema>;
