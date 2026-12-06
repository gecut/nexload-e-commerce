import { cms, customerCmsOptions, protectedProcedures } from "@/shared/lib";

export const checkoutRouter = {
  placeOrder: protectedProcedures.checkout.placeOrder.handler(({ context, input, }) => cms.operations.checkout.placeOrder(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  preview: protectedProcedures.checkout.preview.handler(({ context, input, }) => cms.operations.checkout.preview(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
};
