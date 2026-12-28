import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { requireCustomer } from "@/modules/auth";
import { loadProductCards } from "@/modules/catalog";
import { relationId } from "@/shared/lib";

type WishlistHandlers = CMSOperationHandlers<typeof cmsOperations>["wishlist"];

export const wishlistHandlers: WishlistHandlers = {
  async list({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const links = await req.payload.find({
      collection: "wishlist-items",
      depth: 0,
      limit: 100,
      overrideAccess: false,
      req,
      where: { customer: { equals: input.customerId, }, },
    });

    return loadProductCards(req, links.docs.map((link) => relationId(link.product)), new Date());
  },

  async toggle({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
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

    const product = await req.payload.find({
      collection: "products",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      req,
      where: {
        and: [
          { id: { equals: input.productId, }, },
          { status: { equals: "published", }, },
        ],
      },
    });

    if (product.docs.length === 0) throw errors.NOT_FOUND();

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
