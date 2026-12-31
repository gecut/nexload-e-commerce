import { oc } from "@orpc/contract";
import { orderEntity } from "@repo/schema";
import * as z from "zod";


export const paymentsApiContract = {
  createAttempt: oc.route({ method: "POST", path: "/payments/attempts", })
    // A request without `targetType` pays an order: the storefront checkout sends `{ idempotencyKey, orderId }`.
    .input(z.discriminatedUnion("targetType", [
      z.object({
        idempotencyKey: z.uuid(),
        orderId: orderEntity.idSchema,
        targetType: z.literal("order").default("order"),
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
