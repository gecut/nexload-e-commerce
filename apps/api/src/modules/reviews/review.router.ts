import { cms, customerCmsOptions, protectedProcedures, publicProcedures } from "@/shared/lib";

export const reviewRouter = {
  list: publicProcedures.reviews.list.handler(({ input, }) => cms.operations.reviews.listForProduct(input)),
  submit: protectedProcedures.reviews.submit.handler(({ context, input, }) => cms.operations.reviews.submit(
    {
      body: input.body,
      customer: context.session.userId,
      product: input.productId,
      rating: input.rating,
      title: input.title,
    }, customerCmsOptions(context)
  )),
};
