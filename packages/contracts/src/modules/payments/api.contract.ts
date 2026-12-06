import { oc } from "@orpc/contract";
import { orderEntity } from "@repo/schema";
import { z } from "zod";

export const paymentsApiContract = {
  createAttempt: oc.route({ method: "POST", path: "/payments/attempts", })
    .input(z.object({
      idempotencyKey: z.uuid(),
      orderId: orderEntity.idSchema,
    }))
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
