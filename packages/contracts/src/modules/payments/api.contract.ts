import { oc } from "@orpc/contract";
import { orderEntity } from "@repo/schema";
import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { z } from "zod";

import { customOrderPaymentPurposeSchema } from "../custom-orders/index";

export const paymentsApiContract = {
  createAttempt: oc.route({ method: "POST", path: "/payments/attempts", })
    // A request without `targetType` pays an order: the storefront checkout sends `{ idempotencyKey, orderId }`.
    .input(z.discriminatedUnion("targetType", [
      z.object({
        idempotencyKey: z.uuid(),
        orderId: orderEntity.idSchema,
        targetType: z.literal("order").default("order"),
      }),
      z.object({
        customOrderId: customOrderEntity.idSchema,
        idempotencyKey: z.uuid(),
        purpose: customOrderPaymentPurposeSchema,
        targetType: z.literal("custom-order"),
      })
    ]))
    .output(z.object({
      amount: z.number().int()
        .safe()
        .nonnegative(),
      attemptId: z.union([
        z.string(),
        z.number()
      ]),
      redirectUrl: z.url(),
    })),
};
