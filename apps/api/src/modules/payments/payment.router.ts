import type { PaymentTarget } from "@repo/contracts/cms";

import { zibalDescriptor } from "@repo/contracts/payment-descriptors";
import { match } from "ts-pattern";

import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";
import { convertMoney } from "@nexload-sdk/persian";

import { attemptRefusalCode } from "./_attempt-refusal.util";
import { paymentServer } from "./server.service";

export const paymentRouter = {
  createAttempt: protectedProcedures.payments.createAttempt.handler(async ({ context, errors, input, }) => {
    const target = match(input)
      .with(
        { targetType: "order", }, ({ orderId, }): PaymentTarget => ({ orderId, purpose: "full", targetType: "order", })
      )
      .with(
        { targetType: "custom-order", }, ({ customOrderId, purpose, }): PaymentTarget => ({ customOrderId, purpose, targetType: "custom-order", })
      )
      .exhaustive();
    // CMS refuses a target that is not payable now; its CONFLICT passes through the procedure's CMS error mapping.
    const invoice = await cms.operations.payments.resolveInvoice(
      { customerId: context.session.userId, target, }, customerCmsOptions(context)
    );
    // The owner comes from the session, never from the request body.
    const ownerId = String(context.session.userId);

    try {
      const { methods, } = await paymentServer.listMethods({ invoiceId: invoice.invoiceId, ownerId, });
      const method = methods.find(({ available, type, }) => available && type === zibalDescriptor.type);

      // No active Zibal method: the shop cannot take this payment now.
      if (!method) throw errors.CONFLICT();
      const started = await paymentServer.start({
        expectedPayable: method.payable,
        idempotencyKey: input.idempotencyKey,
        invoiceId: invoice.invoiceId,
        methodId: method.methodId,
        ownerId,
      });

      return match(started)
        .with(
          { kind: "redirect", }, ({ attemptId, redirect, }) => ({
            amount: convertMoney(
              method.payable, "IRT"
            ).amount,
            attemptId,
            redirectUrl: match(redirect)
              .with(
                { method: "GET", }, ({ url, }) => url
              )
              .with(
                { method: "POST", }, () => { throw new Error("PAYMENT_REDIRECT_POST_UNSUPPORTED"); }
              )
              .exhaustive(),
          })
        )
        .with(
          { kind: "card-to-card", }, { kind: "awaiting-review", }, () => { throw new Error("PAYMENT_METHOD_NOT_REDIRECT"); }
        )
        .exhaustive();
    } catch (error) {
      const code = attemptRefusalCode(error);

      if (code === null) throw error;

      throw errors[code]({ cause: error, });
    }
  }),
};
