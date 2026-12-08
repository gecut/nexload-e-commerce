import { match } from "ts-pattern";

import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

import { tomanToRial } from "./_rial.util";
import { createZibalPayment } from "./_zibal.adapter";

export const paymentRouter = {
  createAttempt: protectedProcedures.payments.createAttempt.handler(async ({ context, input, }) => {
    const attempt = await cms.operations.payments.createAttempt(
      { customerId: context.session.userId, provider: "zibal", ...input, }, customerCmsOptions(context)
    );

    if (attempt.gatewayToken) {
      return {
        amount: attempt.amount,
        attemptId: attempt.attemptId,
        redirectUrl: `https://gateway.zibal.ir/start/${attempt.gatewayToken}`,
      };
    }
    const amountInRials = tomanToRial(attempt.amount);
    const gateway = await createZibalPayment({
      amount: amountInRials,
      // The merchant reference Zibal shows with the transaction: the order id, or the custom order id and purpose.
      orderId: match(input)
        .with({ targetType: "order", }, ({ orderId, }) => String(orderId))
        .with({ targetType: "custom-order", }, ({ customOrderId, purpose, }) => `custom-order-${customOrderId}-${purpose}`)
        .exhaustive(),
    });
    await cms.operations.payments.attachGatewayToken(
      {
        attemptId: attempt.attemptId,
        customerId: context.session.userId,
        gatewayToken: gateway.trackId,
      }, customerCmsOptions(context)
    );

    return {
      amount: attempt.amount,
      attemptId: attempt.attemptId,
      redirectUrl: gateway.redirectUrl,
    };
  }),
};
