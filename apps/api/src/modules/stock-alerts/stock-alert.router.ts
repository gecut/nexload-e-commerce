import {
  cms,
  consumeRateLimit,
  customerCmsOptions,
  protectedProcedures,
  requestClientIdentity
} from "@/shared/lib";

export const stockAlertRouter = {
  create: protectedProcedures.stockAlerts.create.handler(({ context, errors, input, }) => {
    if (!consumeRateLimit(
      `stock-alert-client:${requestClientIdentity(context)}`, 60, 10 * 60_000
    ) || !consumeRateLimit(
      `stock-alert:${context.session.userId}`, 30, 10 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return cms.operations.stockAlerts.create(
      { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
    );
  }),
  list: protectedProcedures.stockAlerts.list.handler(({ context, }) => cms.operations.stockAlerts.list(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  remove: protectedProcedures.stockAlerts.remove.handler(({ context, input, }) => cms.operations.stockAlerts.remove(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
