import { cmsOperations } from "@repo/contracts/cms";

import { hasValidCustomerAssertion } from "../customer-assertion";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

export const wishlistHandlers: WishlistHandlers = {
  async list({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const links = await req.payload.find({
      collection: "wishlist-items",
      depth: 1,
      limit: 100,
      overrideAccess: false,
      req,
      where: { customer: { equals: input.customerId, }, },
    });

    return links.docs.flatMap((link) => {
      if (typeof link.product === "number" || link.product.status !== "published") return [];
      return [{
        id: link.product.id,
        image: null,
        maximumPrice: 0,
        minimumPrice: 0,
        slug: link.product.slug,
        title: link.product.title,
      }];
    });
  },

  async toggle({ errors, input, req, }) {
    if (!hasValidCustomerAssertion(req, input.customerId)) throw errors.FORBIDDEN();
    const existing = await req.payload.find({
      collection: "wishlist-items",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { customer: { equals: input.customerId, }, },
          { product: { equals: input.productId, }, }
        ],
      },
    });
    const link = existing.docs[0];
    if (link) {
      await req.payload.delete({
        collection: "wishlist-items",
        id: link.id,
        overrideAccess: false,
        req,
        user: req.user,
      });
      return { wished: false, };
    }

    await req.payload.create({
      collection: "wishlist-items",
      data: {
        customer: Number(input.customerId),
        product: Number(input.productId),
      },
      overrideAccess: false,
      req,
      user: req.user,
    });
    return { wished: true, };
  },
};
