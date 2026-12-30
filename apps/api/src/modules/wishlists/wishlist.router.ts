import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

export const wishlistRouter = {
  add: protectedProcedures.wishlist.add.handler(({ context, input, }) => cms.operations.wishlist.add(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  list: protectedProcedures.wishlist.list.handler(({ context, }) => cms.operations.wishlist.list(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  remove: protectedProcedures.wishlist.remove.handler(({ context, input, }) => cms.operations.wishlist.remove(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
