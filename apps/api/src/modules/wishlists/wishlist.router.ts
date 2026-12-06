import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

export const wishlistRouter = {
  list: protectedProcedures.wishlist.list.handler(({ context, }) => cms.operations.wishlist.list(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  toggle: protectedProcedures.wishlist.toggle.handler(({ context, input, }) => cms.operations.wishlist.toggle(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
