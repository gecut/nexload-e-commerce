import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

export const notificationRouter = {
  list: protectedProcedures.notifications.list.handler(({ context, input, }) => cms.operations.notifications.listForCustomer(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  markAllRead: protectedProcedures.notifications.markAllRead.handler(({ context, }) => cms.operations.notifications.markAllRead(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  markRead: protectedProcedures.notifications.markRead.handler(({ context, input, }) => cms.operations.notifications.markRead(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  unreadCount: protectedProcedures.notifications.unreadCount.handler(({ context, }) => cms.operations.notifications.unreadCount(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
};
