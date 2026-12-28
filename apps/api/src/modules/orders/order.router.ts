import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  requestClientIdentity
} from "@/shared/lib";

export const orderRouter = {
  cancel: protectedProcedures.orders.cancel.handler(({ context, input, }) => cms.operations.orders.cancel(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  detail: protectedProcedures.orders.detail.handler(({ context, input, }) => cms.operations.orders.getForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  list: protectedProcedures.orders.list.handler(({ context, input, }) => cms.operations.orders.listForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  receipt: protectedProcedures.orders.receipt.handler(({ context, input, }) => cms.operations.orders.getReceiptForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  submitRefundDestination: protectedProcedures.orders.submitRefundDestination.handler(({ context, errors, input, }) => {
    const identity = requestClientIdentity(context);

    if (!consumeRateLimit(
      `refund-destination:${identity}:${context.session.userId}`, 10, 60 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return cms.operations.orders.submitRefundDestination(
      { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
    );
  }),
};
